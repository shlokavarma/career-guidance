import { useCallback, useEffect, useRef, useState } from 'react';
import { Languages, Mic, MicOff, ServerOff, Volume2 } from 'lucide-react';
import { ErrorBanner } from '../components/StatusAlert.tsx';
import { IS_PREVIEW_BUILD } from '../services/aiService.ts';

const TARGET_LANGUAGES = [
  { code: 'es', label: 'Spanish (Español)' },
  { code: 'fr', label: 'French (Français)' },
  { code: 'de', label: 'German (Deutsch)' },
  { code: 'ja', label: 'Japanese (日本語)' },
  { code: 'ko', label: 'Korean (한국어)' },
  { code: 'zh', label: 'Mandarin Chinese (中文)' },
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'pt', label: 'Portuguese (Português)' },
  { code: 'it', label: 'Italian (Italiano)' },
  { code: 'ar', label: 'Arabic (العربية)' },
];

interface TranscriptEntry {
  id: string;
  inputText: string;
  outputText: string;
}

function float32ToBase64Pcm16(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const sample = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    float32[i] = int16 / 32768;
  }
  return float32;
}

export function LiveTranslatePage() {
  const [targetLang, setTargetLang] = useState('es');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [error, setError] = useState('');
  const [liveInput, setLiveInput] = useState('');
  const [liveOutput, setLiveOutput] = useState('');
  const [history, setHistory] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isLiveRef = useRef<boolean>(false);

  const liveInputRef = useRef('');
  const liveOutputRef = useRef('');

  const stopAudioQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const stopSession = useCallback(() => {
    isLiveRef.current = false;

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    stopAudioQueue();

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close error
      }
      wsRef.current = null;
    }

    setStatus('idle');
  }, [stopAudioQueue]);

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, [stopSession]);

  const playPcm24kChunk = useCallback((base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const float32 = base64Pcm16ToFloat32(base64Audio);
    if (float32.length === 0) return;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
    };
  }, []);

  const startSession = async () => {
    setError('');
    setLiveInput('');
    setLiveOutput('');
    liveInputRef.current = '';
    liveOutputRef.current = '';
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      await inputCtx.resume();
      await outputCtx.resume();
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${protocol}//${location.host}/ws/translate?targetLang=${encodeURIComponent(targetLang)}`
      );
      wsRef.current = ws;

      ws.onopen = () => {
        isLiveRef.current = true;
        setStatus('live');

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (!isLiveRef.current || ws.readyState !== WebSocket.OPEN) return;
          const channelData = event.inputBuffer.getChannelData(0);
          const base64Pcm = float32ToBase64Pcm16(channelData);
          ws.send(JSON.stringify({ audio: base64Pcm }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            error?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            audio?: string;
            interrupted?: boolean;
            turnComplete?: boolean;
          };

          if (msg.error) {
            setError(msg.error);
            stopSession();
            return;
          }

          if (msg.inputTranscript) {
            liveInputRef.current = (liveInputRef.current + ' ' + msg.inputTranscript).trim();
            setLiveInput(liveInputRef.current);
          }

          if (msg.outputTranscript) {
            liveOutputRef.current = (liveOutputRef.current + ' ' + msg.outputTranscript).trim();
            setLiveOutput(liveOutputRef.current);
          }

          if (msg.audio) {
            playPcm24kChunk(msg.audio);
          }

          if (msg.interrupted) {
            stopAudioQueue();
          }

          if (msg.turnComplete && (liveInputRef.current || liveOutputRef.current)) {
            const entry: TranscriptEntry = {
              id: `tr-${Date.now()}`,
              inputText: liveInputRef.current,
              outputText: liveOutputRef.current,
            };
            setHistory((prev) => [entry, ...prev].slice(0, 20));
            liveInputRef.current = '';
            liveOutputRef.current = '';
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      ws.onerror = () => {
        setError('WebSocket connection error while connecting to live translation.');
        stopSession();
      };

      ws.onclose = () => {
        if (isLiveRef.current) {
          stopSession();
        }
      };
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Microphone access is required for real-time speech translation.'
      );
      stopSession();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Live Speech-to-Speech Translation
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Practice multilingual interviews, collaborate with international hackathon teammates, or translate spoken career pitches in real time with Gemini Live Translation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div>
              <label htmlFor="translate-target-lang" className="sr-only">
                Target Translation Language
              </label>
              <select
                id="translate-target-lang"
                disabled={IS_PREVIEW_BUILD || status !== 'idle'}
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:opacity-60 focus:border-blue-700 focus:outline-none"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    Translate to: {lang.label}
                  </option>
                ))}
              </select>
            </div>

            {status === 'idle' ? (
              <button
                type="button"
                disabled={IS_PREVIEW_BUILD}
                onClick={startSession}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                {IS_PREVIEW_BUILD ? 'Unavailable in preview' : 'Start live translation'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopSession}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors whitespace-nowrap"
              >
                <MicOff className="h-4 w-4" aria-hidden="true" />
                {status === 'connecting' ? 'Cancel connection' : 'Stop microphone'}
              </button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            {status === 'live' && (
              <span
                className="inline-block h-2 w-2 rounded-full bg-emerald-600"
                aria-hidden="true"
              />
            )}
            <span>
              Stream Status:{' '}
              <strong className="text-slate-800">
                {status === 'idle'
                  ? 'Ready'
                  : status === 'connecting'
                    ? 'Connecting to Gemini Live...'
                    : 'Live (16kHz mic input · 24kHz translated audio output)'}
              </strong>
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            Keep speaker volume moderate to prevent mic echo
          </span>
        </div>
      </div>

      {IS_PREVIEW_BUILD && (
        <div
          role="note"
          className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900 flex items-start gap-3"
        >
          <ServerOff className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Live Speech Translation is disabled in this offline Preview Build</p>
            <p className="text-xs leading-relaxed">
              Real-time 16 kHz microphone streaming and 24 kHz audio responses require the Express WebSocket bridge at{' '}
              <code className="font-mono">/ws/translate</code> and a server-side Gemini key. Run the full CareerOS app locally or on Cloud Run to enable live speech translation.
            </p>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-2 min-h-[180px]">
          <p className="text-xs font-semibold text-slate-500">Your Spoken Audio Transcript</p>
          <p className="text-base text-slate-900 leading-relaxed">
            {liveInput || (
              <span className="text-slate-400 text-sm">
                Start speaking once connected to see live input transcription...
              </span>
            )}
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-2 min-h-[180px]">
          <p className="text-xs font-semibold text-blue-800">
            Translated Speech ({TARGET_LANGUAGES.find((l) => l.code === targetLang)?.label})
          </p>
          <p className="text-base text-slate-900 leading-relaxed">
            {liveOutput || (
              <span className="text-slate-400 text-sm">
                Real-time translated audio and transcript will appear here...
              </span>
            )}
          </p>
        </section>
      </div>

      {history.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Translation Turns
            </h3>
          </div>
          <ul className="divide-y divide-slate-100">
            {history.map((item) => (
              <li key={item.id} className="py-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <p className="text-slate-600">{item.inputText || '—'}</p>
                <p className="font-medium text-slate-900">{item.outputText || '—'}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
