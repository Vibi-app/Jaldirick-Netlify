/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const rameshImg = "/src/assets/images/ramesh_driver_1783672218292.jpg";
const priyaImg = "/src/assets/images/priya_customer_1783672233004.jpg";

export const CUSTOMER_PROFILE = {
  name: "Priya",
  avatar: priyaImg,
  rating: 4.5,
  ridesCompleted: 42
};

export const DRIVER_PROFILE = {
  name: "Ramesh",
  avatar: rameshImg,
  rating: 4.8,
  tripsCompleted: 324,
  outstanding: 1650
};

export const LOCATIONS = {
  pickup: {
    name: "Woodstock Juhu",
    coords: { lat: 19.114788, lng: 72.830607 }
  },
  destination: {
    name: "Prime Focus, Khar",
    coords: { lat: 19.072086, lng: 72.834964 }
  }
};

export function formatTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
