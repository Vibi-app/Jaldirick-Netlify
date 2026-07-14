/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum RideStep {
  NOT_STARTED = "NOT_STARTED",
  ASK_LOCATION = "ASK_LOCATION",
  WAIT_SHARE_LOCATION = "WAIT_SHARE_LOCATION",
  ASK_DESTINATION = "ASK_DESTINATION",
  SEARCH_ANIL = "SEARCH_ANIL",
  SEARCH_RAMESH = "SEARCH_RAMESH",
  DRIVER_PROMPT = "DRIVER_PROMPT",
  DRIVER_ACCEPT_LOCATION = "DRIVER_ACCEPT_LOCATION",
  CUSTOMER_TRACK = "CUSTOMER_TRACK",
  DRIVING_TO_PICKUP = "DRIVING_TO_PICKUP",
  TWO_MINS_AWAY = "TWO_MINS_AWAY",
  DRIVER_ARRIVED_GLOW = "DRIVER_ARRIVED_GLOW",
  OTP_SHARE = "OTP_SHARE",
  OTP_INPUT_GLOW = "OTP_INPUT_GLOW",
  RIDE_STARTED = "RIDE_STARTED",
  IN_TRANSIT = "IN_TRANSIT",
  FARE_COLLECT = "FARE_COLLECT",
  RATE_CUSTOMER = "RATE_CUSTOMER",
  CUSTOMER_PAY_RATE = "CUSTOMER_PAY_RATE",
  COMPLETED = "COMPLETED"
}

export interface Message {
  id: string;
  sender: "JR" | "P" | "D"; // JR: Chatbot, P: Priya, D: Ramesh (Driver)
  text: string;
  timestamp: string;
  type: "text" | "location" | "card" | "rate" | "button";
  locationCoords?: { lat: number; lng: number };
  cardData?: {
    title: string;
    avatar?: string;
    rating?: number;
    trips?: number;
    details?: { label: string; value: string }[];
  };
}

export interface DatabaseState {
  currentLocationName: string | null;
  currentLocationCoords: { lat: number; lng: number } | null;
  destinationName: string | null;
  otp: string;
  driverRating: number | null;
  customerRating: number | null;
  outstandingBalance: number;
  totalTripsCompleted: number;
  logs: Array<{ timestamp: string; action: string; details: string }>;
}

export type TabType = "priya" | "ramesh";
