
"use client";

import { useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { socket } from "../../lib/socket";
import { useRoom } from "./hooks/useRoom";
import { useTriviaBlitzGame } from "./hooks/useTriviaBlitzGame";
import { useWordTrapGame } from "./hooks/useWordTrapGame";
import { useDrawGuessSettings } from "./hooks/useDrawGuessSettings";
import { useDrawGuessGame } from "./hooks/useDrawGuessGame";
import GameSelection from "./components/GameSelection";
import TriviaSettings from "./components/TriviaSettings";
import DrawGuessSettings from "./components/games/DrawGuessSettings";
import PlayerList from "./components/PlayerList";
import RoomActions from "./components/RoomActions";
import RoomHeader from "./components/RoomHeader";
import ImpostorGame from "./components/games/ImpostorGame";
import TriviaBlitzGame from "./components/games/TriviaBlitzGame";
import WildRushGame from "./components/games/WildRushGame";
import WordTrapGame from "./components/games/WordTrapGame";
import DrawGuessGame from "./components/games/DrawGuessGame";

export default function RoomLobbyPage() {
  const params = useParams<{ code: string }>();
  const code = params.code.toUpperCase();

  const initialSelectionAttempted = useRef(false);

  const {
    room,
    playerId,
    loading,
    error,
    copied,
    startError,
    starting,
    leaving,
    leaveError,
    selectingGame,
    selectGameError,
    restartingGame,
    restartGameError,
    returningToLobby,
    returnToLobbyError,
    isHost,
    selectedGame,
    everyoneReady,
    enoughPlayers,
    impostorInfo,
    impostorGame,
    hasVoted,
    startingImpostorVoting,
    startVotingError,
    submittingVote,
    voteError,
    copyInviteLink,
    leaveRoom,
    toggleReady,
    selectGame,
    startGame,
    restartGame,
    returnToLobby,
    startImpostorVoting,
    submitImpostorVote,
    wildRushGame,
    wildRushHand,
    wildRushPlayerState,
    wildRushError,
    wildRushActionPending,
    playWildRushCard,
    drawWildRushCard,
    respondToWildRushAction,
    updatingTriviaSettings,
    triviaSettingsError,
    updateTriviaSettings,
  } = useRoom(code);

  const {
    triviaGame,
    triviaPlayerState,
    submittingAnswer,
    answerError,
    submitTriviaAnswer,
  } = useTriviaBlitzGame();

  const {
    wordTrapGame,
    privateState: wordTrapPrivateState,
    guess: wordTrapGuess,
    setGuess: setWordTrapGuess,
    submittingGuess,
    guessError,
    hasGuessed,
    submitGuess,
  } = useWordTrapGame(playerId);

  const {
    drawGuessSettings,
    updatingDrawGuessSettings,
    drawGuessSettingsError,
    updateDrawGuessSettings,
  } = useDrawGuessSettings(isHost);

  const {
    game: drawGuessGame,
    privateState: drawGuessPrivateState,
    guess: drawGuessInput,
    setGuess: setDrawGuessInput,
    submitting: submittingDrawGuess,
    error: drawGuessError,
    hasSubmitted: hasSubmittedDrawGuess,
    updateDrawing,
    submitDrawing,
    submitGuess: submitDrawGuess,
    submitClassicGuess,
    voteForArtist,
  } = useDrawGuessGame();

  useEffect(() => {
    if (initialSelectionAttempted.current || !room) return;

    const storageKey = "gamebase-selected-game";
    const pendingGameId = sessionStorage.getItem(storageKey);

    if (!pendingGameId) return;

    initialSelectionAttempted.current = true;

    if (!isHost || room.hasStarted || room.selectedGameId) {
      sessionStorage.removeItem(storageKey);
      return;
    }

    sessionStorage.removeItem(storageKey);

    selectGame(pendingGameId);
  }, [room, isHost, selectGame]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="text-muted">Loading room...</p>
      </main>
    );
  }

  if (!room || error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div className="w-full max-w-md text-center">
          <p className="text-5xl">🎮</p>
          <h1 className="mt-6 text-3xl font-bold">Unable to load room</h1>
          <p className="mt-3 leading-7 text-muted">
            {error || "This room may no longer be available."}
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex rounded-xl bg-accent-secondary px-6 py-3 font-semibold text-background transition hover:brightness-110"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const isImpostorGame = room.selectedGameId === "impostor";
  const isTriviaBlitzGame = room.selectedGameId === "trivia-blitz";
  const isWildRushGame = room.selectedGameId === "wild-rush";
  const isWordTrapGame = room.selectedGameId === "word-trap";
  const isDrawGuessGame = room.selectedGameId === "draw-guess";

  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-4xl">
        <RoomHeader
          roomCode={room.code}
          hasStarted={room.hasStarted}
          leaving={leaving}
          leaveError={leaveError}
          copied={copied}
          onLeaveRoom={leaveRoom}
          onCopyInviteLink={copyInviteLink}
        />

        {room.hasStarted ? (
          isImpostorGame ? (
            <ImpostorGame
              room={room}
              playerId={playerId}
              isHost={isHost}
              impostorInfo={impostorInfo}
              impostorGame={impostorGame}
              hasVoted={hasVoted}
              startingImpostorVoting={startingImpostorVoting}
              startVotingError={startVotingError}
              submittingVote={submittingVote}
              voteError={voteError}
              restartingGame={restartingGame}
              restartGameError={restartGameError}
              returningToLobby={returningToLobby}
              returnToLobbyError={returnToLobbyError}
              startImpostorVoting={startImpostorVoting}
              submitImpostorVote={submitImpostorVote}
              restartGame={restartGame}
              returnToLobby={returnToLobby}
            />
          ) : isTriviaBlitzGame ? (
            <TriviaBlitzGame
              room={room}
              isHost={isHost}
              triviaGame={triviaGame}
              triviaPlayerState={triviaPlayerState}
              submittingAnswer={submittingAnswer}
              answerError={answerError}
              restartingGame={restartingGame}
              restartGameError={restartGameError}
              returningToLobby={returningToLobby}
              returnToLobbyError={returnToLobbyError}
              submitTriviaAnswer={submitTriviaAnswer}
              restartGame={restartGame}
              returnToLobby={returnToLobby}
            />
          ) : isWildRushGame ? (
            <WildRushGame
              room={room}
              playerId={playerId}
              game={wildRushGame}
              hand={wildRushHand}
              playerState={wildRushPlayerState}
              error={wildRushError}
              actionPending={wildRushActionPending}
              playCard={playWildRushCard}
              drawCard={drawWildRushCard}
              respond={respondToWildRushAction}
              isHost={isHost}
              restartingGame={restartingGame}
              restartGameError={restartGameError}
              returningToLobby={returningToLobby}
              returnToLobbyError={returnToLobbyError}
              restartGame={restartGame}
              returnToLobby={returnToLobby}
            />
          ) : isWordTrapGame ? (
            <WordTrapGame
              room={room}
              playerId={playerId}
              wordTrapGame={wordTrapGame}
              privateState={wordTrapPrivateState}
              guess={wordTrapGuess}
              setGuess={setWordTrapGuess}
              submittingGuess={submittingGuess}
              guessError={guessError}
              hasGuessed={hasGuessed}
              submitGuess={submitGuess}
              isHost={isHost}
              returningToLobby={returningToLobby}
              returnToLobbyError={returnToLobbyError}
              returnToLobby={returnToLobby}
            />
          ) : isDrawGuessGame ? (
            <DrawGuessGame
              room={room}
              playerId={playerId}
              game={drawGuessGame}
              privateState={drawGuessPrivateState}
              guess={drawGuessInput}
              setGuess={setDrawGuessInput}
              submitting={submittingDrawGuess}
              error={drawGuessError}
              hasSubmitted={hasSubmittedDrawGuess}
              updateDrawing={updateDrawing}
              submitDrawing={submitDrawing}
              submitGuess={submitDrawGuess}
              submitClassicGuess={submitClassicGuess}
              voteForArtist={voteForArtist}
              isHost={isHost}
              restartingGame={restartingGame}
              restartGameError={restartGameError}
              returningToLobby={returningToLobby}
              returnToLobbyError={returnToLobbyError}
              restartGame={restartGame}
              returnToLobby={returnToLobby}
            />
          ) : (
            <section className="mt-16 text-center">
              <h1 className="text-3xl font-bold">
                {selectedGame?.name || "Game started"}
              </h1>
              <p className="mt-4 text-muted">
                This game is not implemented yet.
              </p>
            </section>
          )
        ) : (
          <>
            <GameSelection
              selectedGameId={room.selectedGameId}
              playerLimit={room.playerLimit}
              playerCount={room.players.length}
              isHost={isHost}
              hasStarted={room.hasStarted}
              selectingGame={selectingGame}
              selectGameError={selectGameError}
              isConnected={socket.connected}
              onSelectGame={selectGame}
            />

            {room.selectedGameId === "trivia-blitz" && (
              <TriviaSettings
                settings={room.triviaBlitzSettings}
                isHost={isHost}
                hasStarted={room.hasStarted}
                updating={updatingTriviaSettings}
                error={triviaSettingsError}
                onSave={updateTriviaSettings}
              />
            )}

            {room.selectedGameId === "draw-guess" && (
              <DrawGuessSettings
                settings={drawGuessSettings}
                isHost={isHost}
                hasStarted={room.hasStarted}
                playerCount={room.players.length}
                updating={updatingDrawGuessSettings}
                error={drawGuessSettingsError}
                onSave={updateDrawGuessSettings}
              />
            )}

            <PlayerList
              players={room.players}
              playerLimit={room.playerLimit}
              playerId={playerId}
              hasStarted={room.hasStarted}
              isConnected={socket.connected}
              onToggleReady={toggleReady}
            />

            <RoomActions
              isHost={isHost}
              hasStarted={room.hasStarted}
              selectedGame={selectedGame}
              enoughPlayers={enoughPlayers}
              everyoneReady={everyoneReady}
              isConnected={socket.connected}
              starting={starting}
              startError={startError}
              onStartGame={startGame}
            />
          </>
        )}
      </div>
    </main>
  );
}
