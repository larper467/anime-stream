"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { Expand, Gauge, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { getEpisodeProgress, saveProgress } from "@/lib/library";

export type VideoSource = {
  episode: number;
  title: string;
  url: string;
  source: string;
};

export default function VideoPlayer({
  animeId,
  animeTitle,
  cover,
  episodes,
  activeEpisode,
  onEpisodeChange,
}: {
  animeId: number;
  animeTitle: string;
  cover: string;
  episodes: VideoSource[];
  activeEpisode: number;
  onEpisodeChange: (episode: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState("");
  const source = useMemo(() => episodes.find(item => item.episode === activeEpisode), [episodes, activeEpisode]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source) return;
    setError("");
    if (Hls.isSupported() && source.url.includes(".m3u8")) {
      const hls = new Hls();
      hlsRef.current = hls;
      hls.loadSource(source.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) setError("This authorized stream could not be loaded.");
      });
    } else {
      video.src = source.url;
    }
    const resume = getEpisodeProgress(animeId, activeEpisode);
    const restore = () => {
      if (resume && resume.currentTime > 5 && resume.currentTime < (resume.duration - 5)) video.currentTime = resume.currentTime;
    };
    video.addEventListener("loadedmetadata", restore, { once: true });
    return () => {
      video.removeEventListener("loadedmetadata", restore);
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [source, animeId, activeEpisode]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  const save = () => {
    const video = videoRef.current;
    if (!video || !source || !video.duration) return;
    saveProgress({
      animeId,
      episode: activeEpisode,
      currentTime: video.currentTime,
      duration: video.duration,
      title: animeTitle,
      cover,
      updatedAt: Date.now(),
    });
  };

  if (!source) return null;

  const index = episodes.findIndex(item => item.episode === activeEpisode);
  const previous = episodes[index - 1]?.episode;
  const next = episodes[index + 1]?.episode;

  return (
    <div ref={containerRef} className="relative overflow-hidden rounded-2xl bg-black shadow-[0_30px_80px_rgba(0,0,0,.5)] ring-1 ring-white/[0.08]">
      <video
        ref={videoRef}
        controls
        preload="metadata"
        poster={cover}
        className="aspect-video w-full bg-black"
        onPlay={() => setPaused(false)}
        onPause={() => { setPaused(true); save(); }}
        onEnded={() => { save(); if (next) onEpisodeChange(next); }}
        onTimeUpdate={() => {
          const video = videoRef.current;
          if (video && Math.floor(video.currentTime) % 5 === 0) save();
        }}
        onError={() => setError("This authorized stream could not be loaded.")}
      />
      {error ? <div className="absolute inset-0 grid place-items-center bg-black/85 p-6 text-center text-sm text-zinc-300"><div><p className="font-bold text-white">Playback unavailable</p><p className="mt-2">{error}</p></div></div> : null}
      <div className="absolute bottom-14 left-3 flex items-center gap-2 opacity-0 transition hover:opacity-100 md:opacity-100">
        {previous ? <button onClick={() => onEpisodeChange(previous)} className="grid h-9 w-9 place-items-center rounded-full bg-black/60 backdrop-blur" aria-label="Previous episode"><SkipBack size={16} /></button> : null}
        <button onClick={togglePlayback} className="grid h-9 w-9 place-items-center rounded-full bg-black/60 backdrop-blur" aria-label={paused ? "Play" : "Pause"}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
        {next ? <button onClick={() => onEpisodeChange(next)} className="grid h-9 w-9 place-items-center rounded-full bg-black/60 backdrop-blur" aria-label="Next episode"><SkipForward size={16} /></button> : null}
      </div>
      <div className="absolute bottom-14 right-3 flex items-center gap-2 md:opacity-100">
        <button onClick={() => setMuted(value => { if (videoRef.current) videoRef.current.muted = !value; return !value; })} className="grid h-9 w-9 place-items-center rounded-full bg-black/60 backdrop-blur" aria-label="Toggle mute">{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
        <label className="flex h-9 items-center gap-1 rounded-full bg-black/60 px-2 backdrop-blur">
          <Gauge size={14} />
          <select value={speed} onChange={event => setSpeed(Number(event.target.value))} className="bg-transparent text-xs outline-none" aria-label="Playback speed">
            {[0.75, 1, 1.25, 1.5, 2].map(value => <option key={value} value={value} className="bg-[#151720]">{value}x</option>)}
          </select>
        </label>
        <button onClick={() => containerRef.current?.requestFullscreen()} className="grid h-9 w-9 place-items-center rounded-full bg-black/60 backdrop-blur" aria-label="Fullscreen"><Expand size={16} /></button>
      </div>
    </div>
  );
}
