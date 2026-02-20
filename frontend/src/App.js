import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Brain, Clock, Activity, TrendingUp, RotateCcw } from 'lucide-react';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';
const API = `${BACKEND_URL}/api`;

function App() {
  const [text, setText] = useState('');
  const [metrics, setMetrics] = useState({
    wpm: 0,
    avgHoldTime: 0,
    avgFlightTime: 0,
    variance: 0,
    backspaces: 0,
    consistency: 0,
  });
  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionTime, setSessionTime] = useState(0);
  const [isActive, setIsActive] = useState(false);

  const keyDownTimes = useRef({});
  const flightTimes = useRef([]);
  const holdTimes = useRef([]);
  const lastKeyDownTime = useRef(null);
  const startTime = useRef(null);
  const inactivityTimer = useRef(null);
  const sessionTimer = useRef(null);

  useEffect(() => {
    if (isActive) {
      sessionTimer.current = setInterval(() => {
        setSessionTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (sessionTimer.current) clearInterval(sessionTimer.current);
    }
    return () => {
      if (sessionTimer.current) clearInterval(sessionTimer.current);
    };
  }, [isActive]);

  const resetInactivityTimer = () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      setIsActive(false);
    }, 3000);
  };

  const handleKeyDown = (e) => {
    const key = e.key;
    
    if (key === 'Backspace') {
      setMetrics((prev) => ({ ...prev, backspaces: prev.backspaces + 1 }));
    }

    if (key.length === 1 || key === 'Backspace') {
      if (!startTime.current) {
        startTime.current = Date.now();
        setIsActive(true);
      }

      const currentTime = Date.now();
      keyDownTimes.current[key] = currentTime;

      if (lastKeyDownTime.current && key.length === 1) {
        const flightTime = (currentTime - lastKeyDownTime.current) / 1000;
        flightTimes.current.push(flightTime);
      }

      lastKeyDownTime.current = currentTime;
      resetInactivityTimer();
      calculateMetrics();
    }
  };

  const handleKeyUp = (e) => {
    const key = e.key;
    
    if (keyDownTimes.current[key] && key.length === 1) {
      const currentTime = Date.now();
      const holdTime = (currentTime - keyDownTimes.current[key]) / 1000;
      holdTimes.current.push(holdTime);
      delete keyDownTimes.current[key];
      calculateMetrics();
    }
  };

  const calculateMetrics = () => {
    const characters = text.length;
    const words = characters / 5;
    const minutes = startTime.current ? (Date.now() - startTime.current) / 60000 : 0;
    const wpm = minutes > 0 ? Math.round((words / minutes) * 10) / 10 : 0;

    const avgHoldTime = holdTimes.current.length > 0
      ? holdTimes.current.reduce((a, b) => a + b, 0) / holdTimes.current.length
      : 0;

    const avgFlightTime = flightTimes.current.length > 0
      ? flightTimes.current.reduce((a, b) => a + b, 0) / flightTimes.current.length
      : 0;

    const variance = flightTimes.current.length > 1
      ? flightTimes.current.reduce((sum, val) => {
          const diff = val - avgFlightTime;
          return sum + diff * diff;
        }, 0) / flightTimes.current.length
      : 0;

    const consistency = variance > 0 ? 1 / (1 + variance) : 1;

    setMetrics({
      wpm: Math.max(0, wpm),
      avgHoldTime: Math.max(0, avgHoldTime * 1000),
      avgFlightTime: Math.max(0, avgFlightTime),
      variance: Math.max(0, variance),
      backspaces: metrics.backspaces,
      consistency: Math.max(0, consistency),
    });
  };

  const handlePredict = async () => {
    if (!text.trim()) {
      alert('Please type some text first!');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/predict`, {
        words_per_minute: metrics.wpm,
        average_key_hold_time_ms: metrics.avgHoldTime,
        time_between_keys_sec: metrics.avgFlightTime,
        variance_in_pauses: metrics.variance,
        number_of_backspaces: metrics.backspaces,
        error_indicator: metrics.backspaces > 0 ? 1 : 0,
        typing_consistency: metrics.consistency,
      });

      setPrediction(response.data);
    } catch (error) {
      console.error('Prediction error:', error);
      alert('Failed to get prediction. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setText('');
    setMetrics({
      wpm: 0,
      avgHoldTime: 0,
      avgFlightTime: 0,
      variance: 0,
      backspaces: 0,
      consistency: 0,
    });
    setPrediction(null);
    setSessionTime(0);
    setIsActive(false);
    keyDownTimes.current = {};
    flightTimes.current = [];
    holdTimes.current = [];
    lastKeyDownTime.current = null;
    startTime.current = null;
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getPredictionStyle = () => {
    if (!prediction) return {};
    
    const styles = {
      focused: {
        bg: 'bg-emerald-950/30',
        border: 'border-emerald-500/50',
        shadow: 'shadow-[0_0_30px_rgba(16,185,129,0.2)]',
        text: 'text-emerald-400',
      },
      distracted: {
        bg: 'bg-amber-950/30',
        border: 'border-amber-500/50',
        shadow: 'shadow-[0_0_30px_rgba(245,158,11,0.2)]',
        text: 'text-amber-400',
      },
      drifting: {
        bg: 'bg-red-950/30',
        border: 'border-red-500/50',
        shadow: 'shadow-[0_0_30px_rgba(239,68,68,0.2)]',
        text: 'text-red-400',
      },
    };

    return styles[prediction.prediction] || styles.focused;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#020617] via-[#0f172a] to-[#1e1b4b] font-inter text-slate-300 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 lg:p-10 min-h-screen">
        <div className="col-span-full">
          <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 shadow-2xl rounded-full h-16 flex items-center justify-between px-8">
            <div className="flex items-center gap-3">
              <Brain className="w-8 h-8 text-cyan-400" />
              <h1 className="font-rajdhani font-bold text-2xl uppercase tracking-wide text-white">Cognitive Load Estimation</h1>
            </div>
            <div className="flex items-center gap-2 font-mono text-cyan-400">
              <Clock className="w-5 h-5" />
              <span>{formatTime(sessionTime)}</span>
            </div>
          </div>
        </div>

        <div className="col-span-1 lg:col-span-8 flex flex-col gap-6">
          <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl p-6">
            <label className="text-xs uppercase tracking-widest text-slate-500 mb-3 font-rajdhani font-semibold block">
              Typing Interface
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              placeholder="Initiate typing sequence..."
              className="w-full h-[50vh] bg-slate-950/80 border border-cyan-500/20 rounded-xl p-6 text-lg font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 shadow-inner resize-none"
            />
          </div>

          <div className="flex gap-4">
            <button
              onClick={handlePredict}
              disabled={isLoading}
              className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-rajdhani font-bold uppercase tracking-wider py-4 px-8 rounded-lg shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Analyzing...' : 'Predict Cognitive Load'}
            </button>
            <button
              onClick={handleReset}
              className="bg-transparent border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 font-rajdhani uppercase tracking-wider py-4 px-8 rounded-lg transition-all flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              Reset
            </button>
          </div>

          {prediction && (
            <div className={`flex flex-col items-center justify-center p-8 rounded-2xl border-2 transition-all duration-500 ${getPredictionStyle().bg} ${getPredictionStyle().border} ${getPredictionStyle().shadow}`}>
              <div className="text-center">
                <p className="text-sm uppercase tracking-widest text-slate-400 mb-2 font-rajdhani">Cognitive State</p>
                <h2 className={`text-5xl font-rajdhani font-bold uppercase mb-4 ${getPredictionStyle().text}`}>
                  {prediction.prediction}
                </h2>
                <div className="space-y-3">
                  <p className="text-slate-300 font-mono">
                    Confidence: <span className={`font-bold ${getPredictionStyle().text}`}>{(prediction.confidence * 100).toFixed(0)}%</span>
                  </p>
                  <div className="w-64 mx-auto h-3 bg-slate-800/50 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPredictionStyle().text.replace('text', 'bg')} transition-all duration-1000 ease-out`}
                      style={{ width: `${prediction.confidence * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="col-span-1 lg:col-span-4 flex flex-col gap-4">
          <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Activity className="w-6 h-6 text-cyan-400" />
              <h3 className="font-rajdhani font-bold text-xl uppercase tracking-wide text-white">Live Metrics</h3>
            </div>

            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-xl p-5 bg-slate-900/40 border border-white/5 group hover:bg-slate-800/50 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-bl-full" />
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 font-rajdhani font-semibold">Words Per Minute</p>
                <p className="text-3xl font-mono font-bold text-white group-hover:text-cyan-400 transition-colors">{metrics.wpm.toFixed(1)}</p>
              </div>

              <div className="relative overflow-hidden rounded-xl p-5 bg-slate-900/40 border border-white/5 group hover:bg-slate-800/50 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-bl-full" />
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 font-rajdhani font-semibold">Avg Hold Time</p>
                <p className="text-3xl font-mono font-bold text-white group-hover:text-cyan-400 transition-colors">{metrics.avgHoldTime.toFixed(2)}ms</p>
              </div>

              <div className="relative overflow-hidden rounded-xl p-5 bg-slate-900/40 border border-white/5 group hover:bg-slate-800/50 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-bl-full" />
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 font-rajdhani font-semibold">Avg Flight Time</p>
                <p className="text-3xl font-mono font-bold text-white group-hover:text-cyan-400 transition-colors">{metrics.avgFlightTime.toFixed(3)}s</p>
              </div>

              <div className="relative overflow-hidden rounded-xl p-5 bg-slate-900/40 border border-white/5 group hover:bg-slate-800/50 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-bl-full" />
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 font-rajdhani font-semibold">Variance</p>
                <p className="text-3xl font-mono font-bold text-white group-hover:text-cyan-400 transition-colors">{metrics.variance.toFixed(4)}</p>
              </div>

              <div className="relative overflow-hidden rounded-xl p-5 bg-slate-900/40 border border-white/5 group hover:bg-slate-800/50 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-bl-full" />
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 font-rajdhani font-semibold">Backspaces</p>
                <p className="text-3xl font-mono font-bold text-white group-hover:text-cyan-400 transition-colors">{metrics.backspaces}</p>
              </div>

              <div className="relative overflow-hidden rounded-xl p-5 bg-slate-900/40 border border-white/5 group hover:bg-slate-800/50 transition-all">
                <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-bl-full" />
                <p className="text-xs uppercase tracking-widest text-slate-500 mb-1 font-rajdhani font-semibold">Typing Consistency</p>
                <p className="text-3xl font-mono font-bold text-white group-hover:text-cyan-400 transition-colors">{metrics.consistency.toFixed(4)}</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 shadow-2xl rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-6 h-6 text-cyan-400" />
              <h3 className="font-rajdhani font-bold text-lg uppercase tracking-wide text-white">Status</h3>
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`} />
              <span className="text-sm font-mono text-slate-400">{isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
