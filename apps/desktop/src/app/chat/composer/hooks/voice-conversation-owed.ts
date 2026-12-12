/**
 * What chained Voice Chat still owes the user once a turn finished under their words.
 *
 * - `held`: words said as the turn finished, while its answer was never heard. They wait while the
 *   loop speaks that answer and go out as the next turn after it (startListening). Submitting them
 *   at once marked the answer spoken and only the reply to the words was heard.
 * - `aside`: an aside was handed to the running turn. One that reached the turn as it was finishing
 *   runs as its own follow-up turn (the agent's leftover steer); its reply answers the user's words,
 *   so the loop waits for it like a turn it submitted.
 */
export interface OwedVoiceSpeech {
  aside: boolean
  held: null | string
}

export const owedNothing = (): OwedVoiceSpeech => ({ aside: false, held: null })

interface UnheardAnswerCheck {
  /** The loop submitted the turn and has not spoken its reply. */
  awaiting: boolean
  busy: boolean
  /** The reply the loop would speak now. */
  answer: null | { pending: boolean }
  /** "Read replies aloud" is on. Off, the answer is read on screen, so nothing waits behind it. */
  readsAloud: boolean
  /** The barge capture tripped while the turn was still running. */
  trippedMidTurn: boolean
}

/** The capture started while the turn ran, the turn has ended since, and its finished answer was
 *  never spoken: the words wait behind it. */
export function waitsForUnheardAnswer({
  answer,
  awaiting,
  busy,
  readsAloud,
  trippedMidTurn
}: UnheardAnswerCheck): boolean {
  return readsAloud && trippedMidTurn && !busy && awaiting && answer !== null && !answer.pending
}

/** The words to submit now: any held words first, then these. Clears the held words. */
export function takeOwedWords(owed: OwedVoiceSpeech, transcript: string): string {
  const words = [owed.held, transcript].filter(Boolean).join(' ')
  owed.held = null

  return words
}

interface TalkingUserCheck {
  /** A barge capture is open: the user is still talking. */
  capturing: boolean
  /** "Read replies aloud" is on. */
  readsAloud: boolean
  /** The capture ended and its words are being transcribed. */
  transcribing: boolean
}

/** An answer that arrives while the user talks never cancels their capture: it waits for their
 *  words. Read aloud, it waits while the capture is open: playback started under them makes echo
 *  cancellation mute the rest of the sentence, so the capture ends on a fragment ("Actually,
 *  swap"). Read-aloud off, it also waits out the transcription: settling it stops the capture and
 *  re-arms the mic, so what the user was saying never goes out. */
export function answerWaitsForUser({ capturing, readsAloud, transcribing }: TalkingUserCheck): boolean {
  return capturing || (!readsAloud && transcribing)
}
