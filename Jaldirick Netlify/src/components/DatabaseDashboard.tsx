/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Database, Table, ArrowRight, RefreshCw, Terminal } from "lucide-react";
import { DatabaseState, RideStep } from "../types";

interface DatabaseDashboardProps {
  dbState: DatabaseState;
  currentStep: RideStep;
}

export const DatabaseDashboard: React.FC<DatabaseDashboardProps> = ({ dbState, currentStep }) => {
  return (
    <div id="database-dashboard-root" className="bg-slate-900 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200 tracking-wide text-sm">JaldiRick DB Monitor (Active Connection)</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>POSTGRESQL v16.2 ONLINE</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Table: Users */}
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-2 border-b border-slate-800 pb-1">
            <Table className="w-3.5 h-3.5" />
            <span>Table: `users`</span>
          </div>
          <table className="w-full text-left text-[10px] border-collapse">
            <thead>
              <tr className="text-slate-500 border-b border-slate-800">
                <th className="pb-1 font-semibold">id</th>
                <th className="pb-1 font-semibold">name</th>
                <th className="pb-1 font-semibold">rating</th>
                <th className="pb-1 font-semibold">trips</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-900 hover:bg-slate-900/40">
                <td className="py-1">1</td>
                <td className="py-1 text-sky-400">Priya (Cust)</td>
                <td className="py-1">{dbState.customerRating ? dbState.customerRating.toFixed(1) : "4.5"}</td>
                <td className="py-1">42</td>
              </tr>
              <tr className="hover:bg-slate-900/40">
                <td className="py-1">2</td>
                <td className="py-1 text-amber-400">Ramesh (Driver)</td>
                <td className="py-1">{dbState.driverRating ? dbState.driverRating.toFixed(1) : "4.8"}</td>
                <td className="py-1">{dbState.totalTripsCompleted}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Table: Rides (Durable State) */}
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-2 border-b border-slate-800 pb-1">
            <Table className="w-3.5 h-3.5" />
            <span>Table: `rides`</span>
          </div>
          <div className="space-y-1.5 text-[10px]">
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">ride_id:</span>
              <span className="text-slate-200 font-bold">#JR-9902</span>
            </div>
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">pickup_location:</span>
              <span className={dbState.currentLocationName ? "text-emerald-400 font-bold" : "text-slate-600"}>
                {dbState.currentLocationName || "NULL"}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">gps_coordinates:</span>
              <span className={dbState.currentLocationCoords ? "text-emerald-400" : "text-slate-600"}>
                {dbState.currentLocationCoords 
                  ? `${dbState.currentLocationCoords.lat.toFixed(4)}, ${dbState.currentLocationCoords.lng.toFixed(4)}` 
                  : "NULL"}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">destination:</span>
              <span className={dbState.destinationName ? "text-sky-400 font-bold" : "text-slate-600"}>
                {dbState.destinationName || "NULL"}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">otp_verification:</span>
              <span className="text-indigo-400 font-semibold">{dbState.otp}</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">ride_status:</span>
              <span className="text-amber-400 font-bold uppercase">{currentStep}</span>
            </div>
          </div>
        </div>

        {/* Table: Accounts (Driver outstanding) */}
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-2 border-b border-slate-800 pb-1">
            <Table className="w-3.5 h-3.5" />
            <span>Table: `accounts_outstanding`</span>
          </div>
          <div className="space-y-1.5 text-[10px]">
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">driver_id:</span>
              <span className="text-amber-400">2 (Ramesh)</span>
            </div>
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">payment_method:</span>
              <span className="text-slate-300">Direct Cash / UPI</span>
            </div>
            <div className="flex justify-between border-b border-slate-900 py-0.5">
              <span className="text-slate-500">fare_collected:</span>
              <span className="text-indigo-400 font-bold">Rs. 185</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">outstanding_balance:</span>
              <span className="text-emerald-400 font-bold text-xs">
                Rs. {dbState.outstandingBalance}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SQL Live Log Stream */}
      <div className="mt-4 bg-slate-950 rounded-lg p-2 border border-slate-800">
        <div className="flex items-center gap-2 mb-2 border-b border-slate-900 pb-1 text-slate-400">
          <Terminal className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-semibold text-[10px]">Live Query Logs (Reactive Listeners)</span>
        </div>
        <div className="space-y-1 max-h-24 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          {dbState.logs.length === 0 ? (
            <div className="text-slate-600 italic text-[10px]">No database queries logged yet. Start booking to see queries.</div>
          ) : (
            dbState.logs.slice().reverse().map((log, idx) => (
              <div key={idx} className="text-[10px] flex items-start gap-1">
                <span className="text-slate-600 shrink-0">[{log.timestamp}]</span>
                <span className="text-indigo-400 shrink-0 font-bold uppercase">{log.action}:</span>
                <span className="text-slate-400 break-all">{log.details}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
