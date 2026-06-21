import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const faces = [
  "taylor-swift", "lionel-messi", "rihanna", "dwayne-johnson", "zendaya", "cristiano-ronaldo",
  "billie-eilish", "keanu-reeves", "beyonce", "tom-holland", "adele", "will-smith",
  "oprah-winfrey", "robert-downey-jr", "ariana-grande", "drake", "lady-gaga", "lebron-james",
  "serena-williams", "gordon-ramsay", "emma-watson", "jackie-chan", "shakira", "snoop-dogg",
];
type Player = { id: string; name: string; secret: string };
type Room = { code: string; players: Player[]; turn: number; winner?: string; lastGuess?: { name: string; face: string; correct: boolean } };

const memory = new Map<string, string>();
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function command(args: (string | number)[]) {
  if (!url || !token) return null;
  const response = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(args), cache: "no-store" });
  if (!response.ok) throw new Error("Storage unavailable");
  return (await response.json()).result;
}

async function get(key: string) { return (await command(["GET", key])) ?? memory.get(key) ?? null; }
async function set(key: string, value: string, nx = false) {
  if (url && token) return command(["SET", key, value, "EX", 86400, ...(nx ? ["NX"] : [])]);
  if (nx && memory.has(key)) return null;
  memory.set(key, value); return "OK";
}

const key = (code: string) => `faces:room:${code}`;
const cleanName = (value: unknown) => String(value ?? "").trim().slice(0, 18);
const randomFace = (except?: string) => faces.filter((face) => face !== except)[Math.floor(Math.random() * (faces.length - (except ? 1 : 0)))];
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
async function load(code: string) { const raw = await get(key(code)); return raw ? JSON.parse(raw) as Room : null; }

function view(room: Room, id: string) {
  const me = room.players.find((player) => player.id === id)!;
  return {
    code: room.code,
    players: room.players.map((player, index) => ({ name: player.name, you: player.id === id, turn: index === room.turn })),
    secret: me.secret,
    winner: room.players.find((player) => player.id === room.winner)?.name,
    lastGuess: room.lastGuess,
  };
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code")?.toUpperCase() ?? "";
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const room = await load(code);
  if (!room || !room.players.some((player) => player.id === id)) return fail("Room not found", 404);
  return NextResponse.json(view(room, id));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action;
    if (action === "create") {
      const name = cleanName(body.name);
      if (name.length < 2) return fail("Use at least 2 characters");
      for (let i = 0; i < 5; i++) {
        const code = Math.random().toString(36).slice(2, 6).toUpperCase();
        const id = crypto.randomUUID();
        const room: Room = { code, players: [{ id, name, secret: randomFace() }], turn: 0 };
        if (await set(key(code), JSON.stringify(room), true)) return NextResponse.json({ ...view(room, id), id });
      }
      return fail("Could not make a room. Try again.", 503);
    }

    const code = String(body.code ?? "").trim().toUpperCase();
    const room = await load(code);
    if (!room) return fail("That room does not exist", 404);

    if (action === "join") {
      const name = cleanName(body.name);
      if (name.length < 2) return fail("Use at least 2 characters");
      if (room.players.length > 1) return fail("That room is full");
      if (room.players[0].name.toLowerCase() === name.toLowerCase()) return fail("Pick a different name");
      const id = crypto.randomUUID();
      room.players.push({ id, name, secret: randomFace(room.players[0].secret) });
      await set(key(code), JSON.stringify(room));
      return NextResponse.json({ ...view(room, id), id });
    }

    const id = String(body.id ?? "");
    const playerIndex = room.players.findIndex((player) => player.id === id);
    if (playerIndex < 0) return fail("Player not found", 403);
    if (action === "guess") {
      const face = String(body.face ?? "");
      if (room.players.length < 2 || room.winner || room.turn !== playerIndex) return fail("It is not your turn");
      if (!faces.includes(face)) return fail("Unknown person");
      const correct = room.players[1 - playerIndex].secret === face;
      room.lastGuess = { name: room.players[playerIndex].name, face, correct };
      if (correct) room.winner = id; else room.turn = 1 - playerIndex;
      await set(key(code), JSON.stringify(room));
      return NextResponse.json(view(room, id));
    }
    return fail("Unknown action");
  } catch { return fail("Something went wrong. Try again.", 500); }
}
