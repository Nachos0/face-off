"use client";

import { FormEvent, useEffect, useState } from "react";

const people = [
  ["taylor-swift", "Taylor Swift", "png"],
  ["lionel-messi", "Lionel Messi", "jpg"],
  ["rihanna", "Rihanna", "png"],
  ["dwayne-johnson", "Dwayne Johnson", "jpg"],
  ["zendaya", "Zendaya", "jpg"],
  ["cristiano-ronaldo", "Cristiano Ronaldo", "jpg"],
  ["billie-eilish", "Billie Eilish", "jpg"],
  ["keanu-reeves", "Keanu Reeves", "jpg"],
  ["beyonce", "Beyonce", "jpg"],
  ["tom-holland", "Tom Holland", "jpg"],
  ["adele", "Adele", "jpg"],
  ["will-smith", "Will Smith", "jpg"],
  ["oprah-winfrey", "Oprah Winfrey", "jpg"],
  ["robert-downey-jr", "Robert Downey Jr.", "jpg"],
  ["ariana-grande", "Ariana Grande", "jpg"],
  ["drake", "Drake", "jpg"],
  ["lady-gaga", "Lady Gaga", "jpg"],
  ["lebron-james", "LeBron James", "jpg"],
  ["serena-williams", "Serena Williams", "jpg"],
  ["gordon-ramsay", "Gordon Ramsay", "jpg"],
  ["emma-watson", "Emma Watson", "jpg"],
  ["jackie-chan", "Jackie Chan", "jpg"],
  ["shakira", "Shakira", "jpg"],
  ["snoop-dogg", "Snoop Dogg", "jpg"],
] as const;

type Game = {
  code: string;
  players: { name: string; you: boolean; turn: boolean }[];
  secret: string;
  winner?: string;
  lastGuess?: { name: string; face: string; correct: boolean };
};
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
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/game", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.id) setId(data.id);
      setGuess(null);
      setGame(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Try again");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!game || game.winner || busy) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/game?code=${game.code}&id=${id}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.ok) setGame(await response.json());
        else setError("Room unavailable. Refresh to start again.");
      } catch {
        if (!controller.signal.aborted) setGame({ ...game });
      }
    }, 1200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [game, id, busy]);

  const [joining, setJoining] = useState(false);
  const [copyLabel, setCopyLabel] = useState("Copy code");
  const [hidden, setHidden] = useState(false);
  const [rules, setRules] = useState(false);
  const opponent = game?.players.find((player) => !player.you);
  const yourTurn = Boolean(game?.players.find((player) => player.you)?.turn);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy) api({ action: joining ? "join" : "create", name, code });
  }

  function mark(face: string) {
    setEliminated((list) =>
      list.includes(face)
        ? list.filter((key) => key !== face)
        : [...list, face],
    );
    setGuess(null);
  }

  const header = (
    <header>
      <strong className="brand">
        <i aria-hidden="true" />
        Face Off
      </strong>
      {game && <span className="room-tag">Room {game.code}</span>}
      <button
        className="plain"
        aria-expanded={rules}
        onClick={() => setRules(!rules)}
      >
        {rules ? "Close rules" : "How to play"}
      </button>
    </header>
  );
  const instructions = rules && (
    <section className="rules">
      <ol>
        <li>
          Create a room and share its code. Each player gets a secret face.
        </li>
        <li>
          Ask yes or no questions out loud or on a call. Cross off anyone who
          doesn’t fit.
        </li>
        <li>
          Guess on your turn. A miss gives your friend the next guess. A match
          wins.
        </li>
      </ol>
    </section>
  );
  const sheet = (
    <div className="sheet" aria-hidden="true">
      {[4, 12, 2, 7, -1, 17, 1, 10, 3].map((index, i) =>
        index < 0 ? (
          <div key="mystery" className="mystery">
            ?
          </div>
        ) : (
          <div key={index}>
            <img
              alt=""
              src={`/faces/${people[index][0]}.${people[index][2]}`}
            />
            <small>0{i + 1}</small>
          </div>
        ),
      )}
    </div>
  );

  if (!game)
    return (
      <main>
        {header}
        {instructions}
        <section className="lobby">
          <div className="setup">
            <p className="caption">2 players &nbsp; / &nbsp; 24 faces</p>
            <h1>
              Face <em>Off</em>
            </h1>
            <p className="intro">
              Your friend has a secret face. Ask questions and guess who it is
              before they guess yours.
            </p>
            <form onSubmit={submit}>
              <div className="modes">
                {[false, true].map((mode) => (
                  <button
                    type="button"
                    key={String(mode)}
                    aria-pressed={joining === mode}
                    onClick={() => {
                      setJoining(mode);
                      setError("");
                    }}
                  >
                    {mode ? "Join a friend" : "New game"}
                  </button>
                ))}
              </div>
              <div className="fields">
                <label>
                  Your name
                  <input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={2}
                    maxLength={18}
                    placeholder="Nickname"
                    autoComplete="nickname"
                    required
                  />
                </label>
                {joining && (
                  <label>
                    Room code
                    <input
                      id="code"
                      value={code}
                      onChange={(e) =>
                        setCode(
                          e.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, ""),
                        )
                      }
                      minLength={4}
                      maxLength={4}
                      placeholder="ABCD"
                      autoComplete="off"
                      required
                    />
                  </label>
                )}
              </div>
              <button className="primary" disabled={busy}>
                {busy ? "Connecting…" : joining ? "Join room" : "Create room"}
                <span aria-hidden="true">→</span>
              </button>
              {error && <p role="alert">{error}</p>}
            </form>
          </div>
          {sheet}
        </section>
      </main>
    );

  if (!opponent)
    return (
      <main>
        {header}
        {instructions}
        <section className="lobby">
          <div className="setup">
            <p className="caption">Waiting for player two</p>
            <h1 className="code">{game.code}</h1>
            <p className="intro">
              Send this code to a friend. They can enter it under “Join a
              friend” and the game will start.
            </p>
            <button
              className="primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(game.code);
                  setCopyLabel("Copied!");
                } catch {
                  setCopyLabel("Select the code above to copy");
                }
              }}
            >
              {copyLabel}
            </button>
            {error && <p role="alert">{error}</p>}
            <button className="plain leave" onClick={() => location.reload()}>
              Leave room
            </button>
          </div>
          {sheet}
        </section>
      </main>
    );

  if (game.winner)
    return (
      <main>
        {header}
        {instructions}
        <section className="result">
          <p className="caption">Game over</p>
          <h1>
            {opponent.name === game.winner ? (
              <>{opponent.name} wins!</>
            ) : (
              "You win!"
            )}
          </h1>
          <div className="pair">
            {[
              game.secret,
              game.winner === opponent.name ? "" : game.lastGuess?.face,
            ].map(
              (key, i) =>
                key && (
                  <figure key={key}>
                    <img src={`/faces/${key}.${person(key)[2]}`} alt="" />
                    <figcaption>
                      {i ? "Their face" : "Your face"}
                      <strong>{person(key)[1]}</strong>
                    </figcaption>
                  </figure>
                ),
            )}
          </div>
          <button className="primary" onClick={() => location.reload()}>
            Play again
          </button>
        </section>
      </main>
    );

  return (
    <main className="board">
      {header}
      {instructions}
      <section className="turn">
        <div>
          <p className="caption" role="status">
            {yourTurn ? "Your turn" : opponent.name + "’s turn"}
          </p>
          <h1>
            {yourTurn
              ? "Who did " + opponent.name + " get?"
              : "Answer " + opponent.name + "’s questions."}
          </h1>
          <p>
            {game.lastGuess && !game.lastGuess.correct
              ? game.lastGuess.name +
                " guessed " +
                person(game.lastGuess.face)[1] +
                ". No match."
              : yourTurn
                ? "Ask yes or no questions out loud."
                : "Answer yes or no without giving your face away."}
          </p>
        </div>
        <button
          className="secret"
          aria-pressed={hidden}
          onClick={() => setHidden(!hidden)}
        >
          {hidden ? (
            <span className="unknown">?</span>
          ) : (
            <img
              src={`/faces/${game.secret}.${person(game.secret)[2]}`}
              alt=""
            />
          )}
          <span>
            Your face
            <strong>{hidden ? "Show card" : person(game.secret)[1]}</strong>
            {!hidden && "Tap to hide"}
          </span>
        </button>
      </section>
      <div className="count">
        <b>{people.length - eliminated.length} left</b>
        <span>
          {yourTurn
            ? "Select a face to cross it out or guess."
            : "Tap a face to cross it out or restore it."}
        </span>
      </div>
      <section className="faces" aria-label="Faces">
        {people.map(([key, label, ext]) => (
          <button
            key={key}
            className={`${eliminated.includes(key) ? "out" : ""} ${guess === key ? "selected" : ""}`}
            onClick={() =>
              yourTurn ? setGuess(guess === key ? null : key) : mark(key)
            }
            aria-label={
              label + (eliminated.includes(key) ? ", crossed out" : "")
            }
            aria-pressed={yourTurn ? guess === key : eliminated.includes(key)}
          >
            <img src={`/faces/${key}.${ext}`} alt="" />
            <span>{label}</span>
          </button>
        ))}
      </section>
      {yourTurn && (
        <div className="actions">
          <button
            disabled={!guess || busy}
            onClick={() => guess && mark(guess)}
          >
            {guess && eliminated.includes(guess) ? "Restore" : "Cross out"}
          </button>
          <button
            className="primary"
            disabled={!guess || busy}
            onClick={() =>
              guess &&
              api({ action: "guess", code: game.code, id, face: guess })
            }
          >
            Guess {guess ? person(guess)[1] : "a face"}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
