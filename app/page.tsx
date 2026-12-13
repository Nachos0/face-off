"use client";

import { FormEvent, useEffect, useState } from "react";

const people = [
  ["taylor-swift", "Taylor Swift", "png"], ["lionel-messi", "Lionel Messi", "jpg"],
  ["rihanna", "Rihanna", "png"], ["dwayne-johnson", "Dwayne Johnson", "jpg"],
  ["zendaya", "Zendaya", "jpg"], ["cristiano-ronaldo", "Cristiano Ronaldo", "jpg"],
  ["billie-eilish", "Billie Eilish", "jpg"], ["keanu-reeves", "Keanu Reeves", "jpg"],
  ["beyonce", "Beyonce", "jpg"], ["tom-holland", "Tom Holland", "jpg"],
  ["adele", "Adele", "jpg"], ["will-smith", "Will Smith", "jpg"],
  ["oprah-winfrey", "Oprah Winfrey", "jpg"], ["robert-downey-jr", "Robert Downey Jr.", "jpg"],
  ["ariana-grande", "Ariana Grande", "jpg"], ["drake", "Drake", "jpg"],
  ["lady-gaga", "Lady Gaga", "jpg"], ["lebron-james", "LeBron James", "jpg"],
  ["serena-williams", "Serena Williams", "jpg"], ["gordon-ramsay", "Gordon Ramsay", "jpg"],
  ["emma-watson", "Emma Watson", "jpg"], ["jackie-chan", "Jackie Chan", "jpg"],
  ["shakira", "Shakira", "jpg"], ["snoop-dogg", "Snoop Dogg", "jpg"],
] as const;

type Game = { code: string; players: { name: string; you: boolean; turn: boolean }[]; secret: string; winner?: string; lastGuess?: { name: string; face: string; correct: boolean } };
const person = (id: string) => people.find(([key]) => key === id)!;

export default function Home() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [id, setId] = useState("");
  const [game, setGame] = useState<Game | null>(null);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [guess, setGuess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function api(body: object) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.id) setId(data.id);
      setGame(data);
    } catch (err) { setError(err instanceof Error ? err.message : "Try again"); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    if (!game || game.winner) return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/game?code=${game.code}&id=${id}`, { cache: "no-store" });
      if (response.ok) setGame(await response.json());
    }, 1200);
    return () => clearInterval(timer);
  }, [game, id]);

  const submit = (action: "create" | "join") => (event: FormEvent) => { event.preventDefault(); api({ action, name, code }); };
  const me = game?.players.find((player) => player.you);
  const opponent = game?.players.find((player) => !player.you);

  if (!game) return <main className="landing">
    <header><b>FACE OFF</b><span>2 players · 24 famous faces</span></header>
    <section className="hero"><div className="intro"><p className="kicker">The famous face guessing game</p><h1>WHO DID<br/>THEY <i>GET?</i></h1><p className="lede">Ask yes or no questions. Cross out suspects. Name their secret celebrity before they name yours.</p></div>
      <form className="join" onSubmit={submit(code ? "join" : "create")}><label htmlFor="name">YOUR NAME</label><input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={18} placeholder="Type a nickname" minLength={2} autoComplete="nickname" required/><button type={code ? "button" : "submit"} disabled={busy || name.trim().length < 2} onClick={code ? () => api({ action: "create", name }) : undefined}>CREATE A ROOM <span>↗</span></button><div className="or"><span/>OR JOIN A FRIEND<span/></div><label htmlFor="code">ROOM CODE</label><div className="code-row"><input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={4} placeholder="ABCD"/><button type="submit" disabled={busy || code.length < 4 || name.trim().length < 2}>JOIN</button></div>{error && <p className="error" role="alert">{error}</p>}</form>
    </section><footer><span>ASK</span><span>ELIMINATE</span><span>GUESS</span></footer>
  </main>;

  if (game.players.length < 2) return <main className="waiting"><div className="room-tag">ROOM {game.code}</div><div className="radar"><span>?</span></div><h1>FIND YOUR<br/><i>OPPONENT</i></h1><p>Send your friend this room code</p><button className="copy" onClick={() => navigator.clipboard.writeText(game.code)}>{game.code}<small>CLICK TO COPY</small></button><p className="pulse">Waiting for player two</p></main>;

  if (game.winner) return <main className="finish"><p className="kicker">Identity revealed</p><h1>{game.winner.toUpperCase()} WINS</h1><div className="winner-face"><img src={`/faces/${person(game.secret)[0]}.${person(game.secret)[2]}`} alt={person(game.secret)[1]}/><span>Your person was</span><b>{person(game.secret)[1]}</b></div><button onClick={() => location.reload()}>PLAY AGAIN</button></main>;

  const yourTurn = Boolean(me?.turn);
  return <main className="board">
    <nav><b>FACE OFF</b><span>ROOM {game.code}</span><div>{game.players.map((player) => <span key={player.name} className={player.turn ? "active-player" : ""}>{player.name}{player.you ? " · YOU" : ""}</span>)}</div></nav>
    <section className="identity"><div><p>YOUR SECRET PERSON</p><h2>{person(game.secret)[1]}</h2></div><img src={`/faces/${person(game.secret)[0]}.${person(game.secret)[2]}`} alt={person(game.secret)[1]}/><aside><b>{yourTurn ? "YOUR TURN" : `${opponent?.name.toUpperCase()}'S TURN`}</b><span>{yourTurn ? "Ask one yes or no question, then eliminate faces." : "Answer their question honestly."}</span></aside></section>
    {game.lastGuess && !game.lastGuess.correct && <p className="miss"><b>{game.lastGuess.name}</b> guessed {person(game.lastGuess.face)[1]}. Wrong face.</p>}
    <div className="board-head"><div><p className="kicker">The suspects</p><h1>WHO IS {opponent?.name.toUpperCase()}?</h1></div><span>{people.length - eliminated.length} FACES LEFT</span></div>
    <section className="faces">{people.map(([key, label, ext]) => <button key={key} className={`${eliminated.includes(key) ? "out" : ""} ${guess === key ? "guessing" : ""}`} onClick={() => yourTurn ? setGuess(guess === key ? null : key) : setEliminated((list) => list.includes(key) ? list.filter((item) => item !== key) : [...list, key])} aria-pressed={eliminated.includes(key)}><img src={`/faces/${key}.${ext}`} alt={label}/><span>{label}</span><i>{eliminated.includes(key) ? "OUT" : ""}</i></button>)}</section>
    <div className="actions"><button onClick={() => { if (guess) { setEliminated(list => list.includes(guess) ? list.filter(key => key !== guess) : [...list, guess]); setGuess(null); } }} disabled={!guess}>{guess && eliminated.includes(guess) ? "RESTORE" : "CROSS OUT"}</button><button className="final-guess" onClick={() => guess && api({ action: "guess", code: game.code, id, face: guess })} disabled={!yourTurn || !guess || busy}>GUESS {guess ? person(guess)[1].toUpperCase() : "A FACE"} <span>→</span></button></div>
    {!yourTurn && <p className="hint">Tap portraits while you wait to cross suspects off your own board.</p>}{error && <p className="error floating" role="alert">{error}</p>}
  </main>;
}
