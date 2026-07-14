/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { MapPin, Navigation } from "lucide-react";

interface MapSimulatorProps {
  stage: "idle" | "to_pickup" | "at_pickup" | "to_destination" | "completed";
  progress: number; // 0 to 100
}

export const MapSimulator: React.FC<MapSimulatorProps> = ({ stage, progress }) => {
  // We'll simulate coordinates of the rickshaw
  const [rickshawPos, setRickshawPos] = useState({ x: 100, y: 150 });
  const [angle, setAngle] = useState(0);

  // Defining the path coordinates (SVG viewport coordinates 0-400 width, 0-300 height)
  // Juhu is top-left, Bandra is bottom-right
  const juhu = { x: 80, y: 60, name: "Woodstock Juhu" };
  const bandra = { x: 320, y: 240, name: "Prime Focus, Khar" };
  
  // Starting point for driver Ramesh (comes from top-right to pick up Priya at Juhu)
  const rameshStart = { x: 280, y: 40 };

  useEffect(() => {
    let targetX = 100;
    let targetY = 150;
    let currentAngle = 0;

    if (stage === "idle") {
      // Near Ramesh's start point
      targetX = rameshStart.x;
      targetY = rameshStart.y;
      currentAngle = 180;
    } else if (stage === "to_pickup") {
      // Moving from rameshStart to Juhu
      const p = progress / 100;
      targetX = rameshStart.x + (juhu.x - rameshStart.x) * p;
      targetY = rameshStart.y + (juhu.y - rameshStart.y) * p;
      // Calculate angle
      const dx = juhu.x - rameshStart.x;
      const dy = juhu.y - rameshStart.y;
      currentAngle = Math.atan2(dy, dx) * (180 / Math.PI);
    } else if (stage === "at_pickup") {
      // Parked at Juhu
      targetX = juhu.x;
      targetY = juhu.y;
      currentAngle = 135;
    } else if (stage === "to_destination") {
      // Moving from Juhu to Bandra
      const p = progress / 100;
      
      // Let's make a slight curve/bend for the coastal route (SV Road/Link Road)
      // Control point for a quadratic bezier curve
      const cx = 120;
      const cy = 200;
      
      // Bezier formula: B(t) = (1-t)^2 * P0 + 2*(1-t)*t * P1 + t^2 * P2
      const t = p;
      targetX = Math.pow(1 - t, 2) * juhu.x + 2 * (1 - t) * t * cx + Math.pow(t, 2) * bandra.x;
      targetY = Math.pow(1 - t, 2) * juhu.y + 2 * (1 - t) * t * cy + Math.pow(t, 2) * bandra.y;

      // Calculate approximate tangent for heading angle
      const dt = 0.01;
      const nextT = Math.min(1, t + dt);
      const nextX = Math.pow(1 - nextT, 2) * juhu.x + 2 * (1 - nextT) * nextT * cx + Math.pow(nextT, 2) * bandra.x;
      const nextY = Math.pow(1 - nextT, 2) * juhu.y + 2 * (1 - nextT) * nextT * cy + Math.pow(nextT, 2) * bandra.y;
      currentAngle = Math.atan2(nextY - targetY, nextX - targetX) * (180 / Math.PI);
    } else if (stage === "completed") {
      // Arrived at Bandra
      targetX = bandra.x;
      targetY = bandra.y;
      currentAngle = 45;
    }

    setRickshawPos({ x: targetX, y: targetY });
    setAngle(currentAngle);
  }, [stage, progress]);

  return (
    <div id="map-simulator-container" className="w-full h-64 bg-slate-100 rounded-xl overflow-hidden relative border border-slate-300 shadow-inner">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]"></div>

      {/* Styled SVG Map Canvas */}
      <svg className="w-full h-full" viewBox="0 0 400 300">
        {/* Coastal / Sea Area (Arabian Sea on Left) */}
        <path
          d="M 0,0 L 50,0 Q 40,80 30,150 T 20,300 L 0,300 Z"
          fill="#b3e5fc"
          opacity="0.75"
        />
        <text x="12" y="160" fill="#0288d1" className="text-[10px] font-sans italic select-none" transform="rotate(-90 12 160)">
          ARABIAN SEA
        </text>

        {/* Roads */}
        {/* 1. Link Road (from Juhu to Bandra via control point) */}
        <path
          d="M 80,60 Q 120,200 320,240"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 80,60 Q 120,200 320,240"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeDasharray="4,4"
          strokeLinecap="round"
        />

        {/* 2. Ramesh's incoming road */}
        <path
          d="M 280,40 L 80,60"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Landmark names */}
        <text x="65" y="10" className="text-[10px] fill-slate-400 font-sans">Juhu Chowpatty</text>
        <text x="210" y="275" className="text-[10px] fill-slate-400 font-sans">Bandra West (Carter Road)</text>

        {/* Route path (glowing active route when driving to destination) */}
        {stage === "to_destination" && (
          <path
            d={`M 80,60 Q 120,200 320,240`}
            fill="none"
            stroke="#25d366"
            strokeWidth="4"
            strokeLinecap="round"
            className="animate-pulse"
            strokeDasharray="300"
            strokeDashoffset={300 - (300 * progress) / 100}
          />
        )}

        {/* Woodstock Juhu Pickup Location Marker */}
        <g transform={`translate(${juhu.x}, ${juhu.y})`}>
          <circle r="12" fill="#128c7e" fillOpacity="0.2" className="animate-ping" />
          <circle r="6" fill="#128c7e" />
          <circle r="2" fill="#fff" />
          <text x="10" y="4" className="text-[11px] font-bold fill-slate-800 font-sans bg-white/80 p-0.5 rounded shadow">
            {juhu.name}
          </text>
        </g>

        {/* Shoppers Stop Bandra Destination Marker */}
        <g transform={`translate(${bandra.x}, ${bandra.y})`}>
          <circle r="8" fill="#ef4444" fillOpacity="0.2" className={stage === "to_destination" ? "animate-ping" : ""} />
          <circle r="5" fill="#ef4444" />
          <circle r="1.5" fill="#fff" />
          <text x="-120" y="18" className="text-[11px] font-bold fill-slate-800 font-sans">
            {bandra.name}
          </text>
        </g>

        {/* Ramesh Starting Point Indicator */}
        {stage === "idle" && (
          <g transform={`translate(${rameshStart.x}, ${rameshStart.y})`}>
            <circle r="4" fill="#3b82f6" />
            <text x="8" y="3" className="text-[9px] fill-slate-500 font-sans">Ramesh Spot</text>
          </g>
        )}

        {/* The Animated Auto-Rickshaw Icon */}
        <g transform={`translate(${rickshawPos.x}, ${rickshawPos.y}) rotate(${angle})`}>
          {/* Rickshaw shadow */}
          <rect x="-10" y="-7" width="20" height="14" rx="3" fill="#000" opacity="0.15" />
          
          {/* Rickshaw Body */}
          {/* Yellow Roof */}
          <rect x="-8" y="-6" width="16" height="12" rx="2" fill="#facc15" stroke="#ca8a04" strokeWidth="1" />
          {/* Black Front Canopy */}
          <path d="M 4,-6 L 8,-3 L 8,3 L 4,6 Z" fill="#1e293b" />
          {/* Green Lower Body (Traditional Indian Auto-rickshaw colors: Yellow roof, green body) */}
          <rect x="-8" y="-5" width="11" height="10" rx="1" fill="#15803d" />
          
          {/* Wheels */}
          <rect x="-6" y="-7" width="3" height="1.5" fill="#000" />
          <rect x="-6" y="5.5" width="3" height="1.5" fill="#000" />
          <rect x="5" y="-1" width="3" height="2" fill="#000" />

          {/* Front headlight glowing */}
          {(stage === "to_pickup" || stage === "to_destination") && (
            <polygon points="8,-2 18,-6 18,6 8,2" fill="#fef08a" opacity="0.4" />
          )}
        </g>
      </svg>

      {/* Floating Status Card */}
      <div className="absolute top-2 left-2 bg-white/95 px-3 py-1.5 rounded-lg border border-slate-200 shadow-md text-xs font-sans text-slate-700 flex items-center gap-2">
        <div className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
        </div>
        <div>
          <span className="font-semibold text-slate-950">GPS Live Tracker</span>:{" "}
          {stage === "idle" && "Waiting for Booking"}
          {stage === "to_pickup" && `Ramesh approaching Woodstock Juhu (${progress}%)`}
          {stage === "at_pickup" && "Ramesh arrived at pickup spot"}
          {stage === "to_destination" && `Driving to Prime Focus, Khar (${progress}%)`}
          {stage === "completed" && "Arrived at Prime Focus!"}
        </div>
      </div>
    </div>
  );
};
