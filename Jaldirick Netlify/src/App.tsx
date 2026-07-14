/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  RideStep, 
  Message, 
  DatabaseState, 
  TabType 
} from "./types";
import { WhatsAppChat } from "./components/WhatsAppChat";
import { CUSTOMER_PROFILE, DRIVER_PROFILE, LOCATIONS, formatTime } from "./data";
import { 
  Navigation, 
  Phone, 
  MessageSquare, 
  AlertOctagon, 
  Map, 
  Star,
  Compass,
  ArrowRight,
  Sparkles,
  Info
} from "lucide-react";

let messageIdCounter = 0;
const generateUniqueId = (prefix: string): string => {
  messageIdCounter += 1;
  return `${prefix}_${Date.now()}_${messageIdCounter}_${Math.random().toString(36).substring(2, 7)}`;
};

export default function App() {
  // Current active WhatsApp tab: Priya (Customer) or Ramesh (Driver)
  const [activeTab, setActiveTab] = useState<TabType>("priya");
  
  // Current step of the automated ride hailing workflow
  const [step, setStep] = useState<RideStep>(RideStep.NOT_STARTED);
  
  // Simulated database persistence state
  const [dbState, setDbState] = useState<DatabaseState>({
    currentLocationName: null,
    currentLocationCoords: null,
    destinationName: null,
    otp: "3567",
    driverRating: null,
    customerRating: null,
    outstandingBalance: DRIVER_PROFILE.outstanding,
    totalTripsCompleted: DRIVER_PROFILE.tripsCompleted,
    logs: []
  });

  // Chat message stores
  const [priyaMessages, setPriyaMessages] = useState<Message[]>([
    {
      id: "init_jr",
      sender: "JR",
      text: "Welcome to JaldiRick (JR) 🛺! Ready to book a fast, secure auto-rickshaw right here in WhatsApp?\n\nClick the 'Book Ride' button below to begin your journey!",
      timestamp: formatTime(),
      type: "text"
    }
  ]);

  const [rameshMessages, setRameshMessages] = useState<Message[]>([
    {
      id: "init_driver",
      sender: "JR",
      text: "Welcome back, Ramesh! Your driver terminal is active. Waiting for incoming ride assignments...",
      timestamp: formatTime(),
      type: "text"
    }
  ]);

  // Input states
  const [priyaInput, setPriyaInput] = useState("");
  const [rameshInput, setRameshInput] = useState("");

  // Countdown timers
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeTimerName, setActiveTimerName] = useState<string | null>(null);

  // Animated journey states for GPS Map
  const [mapStage, setMapStage] = useState<"idle" | "to_pickup" | "at_pickup" | "to_destination" | "completed">("idle");
  const [mapProgress, setMapProgress] = useState(0);
  const [transitState, setTransitState] = useState<"not_started" | "waiting_for_traffic_query" | "traffic_query_sent" | "jr_traffic_replied">("not_started");
  const [showShareLocationBtn, setShowShareLocationBtn] = useState(false);
  const [showRameshShareLocationBtn, setShowRameshShareLocationBtn] = useState(false);
  const [showLocationOptions, setShowLocationOptions] = useState(false);
  const [showNavigationOptions, setShowNavigationOptions] = useState(false);
  const [showTrackingOptions, setShowTrackingOptions] = useState(false);

  // Status Alerts/Toasts for tab shifts
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const travelIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to trigger database logging
  const addDbLog = (action: string, details: string) => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false });
    setDbState((prev) => ({
      ...prev,
      logs: [...prev.logs, { timestamp, action, details }]
    }));
  };

  // Helper to show automated tab shift alerts
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Countdown Timer controller
  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      countdownIntervalRef.current = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    } else if (countdown === 0) {
      handleCountdownExpiry();
    }

    return () => {
      if (countdownIntervalRef.current) {
        clearTimeout(countdownIntervalRef.current);
      }
    };
  }, [countdown]);

  // Cleanup travel interval on unmount
  useEffect(() => {
    return () => {
      if (travelIntervalRef.current) {
        clearInterval(travelIntervalRef.current);
      }
    };
  }, []);

  // Shift to Driver tab automatically after 5 sec (when countdown reaches 25)
  useEffect(() => {
    if (step === RideStep.SEARCH_RAMESH && countdown !== null && countdown <= 25) {
      setStep(RideStep.DRIVER_PROMPT);
      setActiveTab("ramesh");
      showToast("🔄 Auto-Shift: Switched to Ramesh (Driver view) for incoming booking!");
      
      // Ensure Ramesh's incoming request is logged and displayed in messages
      setRameshMessages((prev) => {
        if (prev.some(m => m.id === "incoming_req_ramesh")) return prev;
        return [
          ...prev,
          {
            id: "incoming_req_ramesh",
            sender: "JR",
            text: "Hi Ramesh.There is a new ride.Please Accept it . You have 30 sec",
            timestamp: formatTime(),
            type: "text"
          }
        ];
      });
    }
  }, [countdown, step]);

  // Handles timer expiries for Anil or Ramesh booking searches
  const handleCountdownExpiry = () => {
    setCountdown(null);
    
    if (step === RideStep.SEARCH_ANIL) {
      // Anil timer expired -> move to Ramesh
      addDbLog("TIMEOUT", "Driver Anil failed to accept ride JR-9902 in 30 seconds.");
      
      const updatedMessages = [
        ...priyaMessages,
        {
          id: generateUniqueId("anil_fail"),
          sender: "JR",
          text: "Anil didn’t accept the ride .. moving on, searching the next closest driver. 🔎",
          timestamp: formatTime(),
          type: "text"
        },
        {
          id: generateUniqueId("ramesh_search"),
          sender: "JR",
          text: "Found Ramesh 🛺 .. waiting for him to accept the ride.\n\n⏱️ Ramesh has 30 seconds to accept...",
          timestamp: formatTime(),
          type: "text"
        }
      ] as Message[];
      
      setPriyaMessages(updatedMessages);
      setStep(RideStep.SEARCH_RAMESH);
      
      setCountdown(30);
      setActiveTimerName("Ramesh Accept Booking");
      addDbLog("INSERT", "Created ride assignment JR-9902 for Driver Ramesh (Pending accept).");
    } else if (step === RideStep.SEARCH_RAMESH || step === RideStep.DRIVER_PROMPT) {
      // Ramesh didn't accept -> Reset ride search or show error
      addDbLog("TIMEOUT", "Ramesh failed to accept the ride. Searching other drivers...");
      setPriyaMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("ramesh_fail"),
          sender: "JR",
          text: "Ramesh didn't accept. Re-initiating booking search...",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
      setStep(RideStep.NOT_STARTED);
    }
  };

  // Skip / Fast-Forward countdowns
  const handleSkipTimer = () => {
    handleCountdownExpiry();
  };

  // STEP TRIGGERS & SEND CONTROLLER
  const handlePriyaSend = (textToSend?: string | any) => {
    const rawText = (typeof textToSend === "string" ? textToSend : "") || priyaInput;
    if (!rawText || !rawText.trim()) return;

    const userMsg: Message = {
      id: generateUniqueId("p_msg"),
      sender: "P",
      text: rawText,
      timestamp: formatTime(),
      type: "text"
    };

    setPriyaMessages((prev) => [...prev, userMsg]);
    setPriyaInput("");

    // State machine logic
    if (step === RideStep.NOT_STARTED) {
      // Prompt says: "Priya click Book ride -> Conversation starts -> JR: what’s your current location"
      setStep(RideStep.ASK_LOCATION);
      
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_loc"),
            sender: "JR",
            text: "What’s your current location? 📍",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
        addDbLog("QUERY", "Priya initiated ride request booking state machine.");
      }, 2200);

    } else if (step === RideStep.ASK_LOCATION) {
      // JR: can you share your current location
      setStep(RideStep.WAIT_SHARE_LOCATION);
      
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_share"),
            sender: "JR",
            text: "Can you share your current location? 📲",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
        
        // After JR asks for the current location, apply a little delay and then show the button
        setTimeout(() => {
          setShowShareLocationBtn(true);
        }, 1500);
      }, 2200);

    } else if (step === RideStep.ASK_DESTINATION) {
      // JR asks destination -> Searching Nearest Auto -> Anil timer
      setStep(RideStep.SEARCH_ANIL);
      
      const destinationVal = rawText.trim() || LOCATIONS.destination.name;
      setDbState((prev) => ({
        ...prev,
        destinationName: destinationVal
      }));
      addDbLog("UPDATE", `rides SET destination = '${destinationVal}' WHERE id = 'JR-9902';`);

      // Stagger searching message first
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_search"),
            sender: "JR",
            text: "Searching the nearest auto... 🔍",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
        
        // Follow up with found message after 2.5 seconds
        setTimeout(() => {
          setPriyaMessages((prev) => [
            ...prev,
            {
              id: generateUniqueId("jr_found_anil"),
              sender: "JR",
              text: "Found Anil, waiting for him to accept the ride. 🛺\n\n⏱️ Anil has 30 seconds to accept...",
              timestamp: formatTime(),
              type: "text"
            }
          ]);
          setCountdown(30);
          setActiveTimerName("Anil Accept Booking");
        }, 2500);
      }, 1500);

    } else if (step === RideStep.IN_TRANSIT && transitState === "waiting_for_traffic_query") {
      setTransitState("traffic_query_sent");
      addDbLog("QUERY", `Priya asked about traffic condition: "${rawText.trim()}"`);
      
      // JR replies after 2000ms
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_traffic_response_msg"),
            sender: "JR",
            text: "The traffic is a bit heavy on SV road but rest is clear . You should reach by 19:20 🗺️⏳",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
        setTransitState("jr_traffic_replied");
        
        // After 5 seconds, automatically shift back to Ramesh (Driver tab) and arrive at destination
        setTimeout(() => {
          setActiveTab("ramesh");
          showToast("🏁 Destination reached! Tap the growing 'End Ride' button to complete the trip.");
          
          if (travelIntervalRef.current) {
            clearInterval(travelIntervalRef.current);
            travelIntervalRef.current = null;
          }
          setMapStage("completed");
          setMapProgress(100);
          handleRideArrivedAtDestination();
        }, 5000);
      }, 2000);
    }
  };

  // Handles manual location sharing
  const handlePriyaShareLocation = () => {
    if (step !== RideStep.WAIT_SHARE_LOCATION) return;

    setShowShareLocationBtn(false);

    // Simulate location sharing
    const locMsg: Message = {
      id: generateUniqueId("p_loc"),
      sender: "P",
      text: LOCATIONS.pickup.name,
      timestamp: formatTime(),
      type: "location",
      locationCoords: LOCATIONS.pickup.coords
    };

    setPriyaMessages((prev) => [...prev, locMsg]);
    
    // Save to simulated DB
    setDbState((prev) => ({
      ...prev,
      currentLocationName: LOCATIONS.pickup.name,
      currentLocationCoords: LOCATIONS.pickup.coords
    }));
    
    addDbLog("INSERT", `rides (customer_id, pickup, lat, lng) VALUES (1, '${LOCATIONS.pickup.name}', 19.114788, 72.830607);`);

    setStep(RideStep.ASK_DESTINATION);

    setTimeout(() => {
      setPriyaMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("jr_dest"),
          sender: "JR",
          text: "Where do you wish to go? 🎯",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
    }, 2200);
  };

  // Handles Ramesh Driver Accepts
  const handleRameshAccept = () => {
    if (step !== RideStep.DRIVER_PROMPT) return;
    
    setCountdown(null); // stop the 30s timer
    setStep(RideStep.DRIVER_ACCEPT_LOCATION);
    addDbLog("UPDATE", "rides SET driver_id = 2, status = 'ACCEPTED' WHERE id = 'JR-9902';");

    // Send driver's response first
    setRameshMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("ramesh_accept"),
        sender: "D",
        text: "I accept Priya's booking! Let's complete this ride.",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    // Send JR's live location share prompt after a readable delay of 1800ms
    setTimeout(() => {
      setRameshMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("ramesh_share_prompt"),
          sender: "JR",
          text: "Please share your live location with Priya 📍",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
      
      // Delayed Visibility: The Driver's "Share Live Location" button remains hidden until JR explicitly asks in the chat, followed by a 1500ms delay.
      setTimeout(() => {
        setShowRameshShareLocationBtn(true);
      }, 1500);
    }, 1800);
  };

  // Handles Ramesh shares location
  const handleRameshShareLocation = () => {
    if (step !== RideStep.DRIVER_ACCEPT_LOCATION) return;

    setShowRameshShareLocationBtn(false);

    const locMsg: Message = {
      id: generateUniqueId("d_loc"),
      sender: "D",
      text: "Driver Ramesh Live Location",
      timestamp: formatTime(),
      type: "location",
      locationCoords: { lat: 19.0800, lng: 72.8300 } // Near Juhu
    };

    setRameshMessages((prev) => [...prev, locMsg]);
    addDbLog("UPDATE", "rides SET driver_lat = 19.0800, driver_lng = 72.8300, status = 'LIVE_LOCATION_SHARED' WHERE id = 'JR-9902';");

    // Automatically shift to Customer Priya Tab after 3 seconds
    setTimeout(() => {
      setActiveTab("priya");
      showToast("🔄 Auto-Shift: Switched to Customer Priya to track driver arrival!");
      setStep(RideStep.CUSTOMER_TRACK);

      // Stagger JR accept notification 1200ms after tab switch to let user read it smoothly
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_ramesh_accept"),
            sender: "JR",
            text: `Ramesh has accepted the ride! 🛺\n\n👤 Name: Ramesh\n⭐️ Rating: 4.8\n📦 Trips Completed: 324\n\nHe is on his way to Woodstock Juhu.`,
            timestamp: formatTime(),
            type: "text"
          }
        ]);
      }, 1200);

      // Start Journey simulation to pickup
      simulateJourneyToPickup();
    }, 3000);
  };

  // Simulates Ramesh driving to pick up Priya
  const simulateJourneyToPickup = () => {
    setMapStage("to_pickup");
    setMapProgress(0);

    let currentProgress = 0;
    // Smooth and deliberate progress ticker to allow user to follow the chat updates
    const interval = setInterval(() => {
      currentProgress += 10;
      if (currentProgress >= 100) {
        clearInterval(interval);
        setMapProgress(100);
        handleRameshArrivedAtPickup();
      } else {
        setMapProgress(currentProgress);
      }
    }, 1000);

    // Live updates in chat
    // 1. Ramesh has started and is on his way
    setTimeout(() => {
      setPriyaMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("jr_journey_start"),
          sender: "JR",
          text: "Ramesh has started and is on his way 🛺💨",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
    }, 1500);

    // 2. Ramesh has reached Good Shepherd Church 2 min away from location
    setTimeout(() => {
      setPriyaMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("jr_journey_church"),
          sender: "JR",
          text: "Ramesh has reached Good Shepherd Church 2 min away from location ⛪🛺",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
    }, 4500);

    // 3. Ramesh is 30sec away
    setTimeout(() => {
      setPriyaMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("jr_journey_30sec"),
          sender: "JR",
          text: "Ramesh is 30sec away ⏱️🛺",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
    }, 7500);
  };

  // Triggers once driver reaches pickup location (ends journey to pickup)
  const handleRameshArrivedAtPickup = () => {
    setMapStage("at_pickup");
    addDbLog("UPDATE", "rides SET driver_arrived = TRUE WHERE id = 'JR-9902';");
    
    // Automatically shift to Driver view after 1500ms
    setTimeout(() => {
      setActiveTab("ramesh");
      showToast("🔄 Auto-Shift: Switched to Driver Ramesh for arrival check!");
      setStep(RideStep.DRIVER_ARRIVED_GLOW);

      // Stagger JR arrived hint message after another 1200ms
      setTimeout(() => {
        setRameshMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_arrive_hint"),
            sender: "JR",
            text: "You have reached Woodstock Juhu. Click the button below to announce arrival. 🏁",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
      }, 1200);
    }, 1500);
  };

  // Ramesh clicks "Arrived Location"
  const handleRameshClickArrived = () => {
    if (step !== RideStep.DRIVER_ARRIVED_GLOW) return;

    addDbLog("UPDATE", "rides SET status = 'ARRIVED' WHERE id = 'JR-9902';");
    setRameshMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("d_arrived"),
        sender: "D",
        text: "I have arrived at Woodstock Juhu! Standing near the main entrance.",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    // Shift to Priya after 2000ms to announce arrival smoothly
    setTimeout(() => {
      setActiveTab("priya");
      showToast("🔄 Auto-Shift: Switched to Priya to view OTP!");
      setStep(RideStep.OTP_SHARE);

      // Stagger JR customer arrived notification after another 1500ms
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_customer_arrived"),
            sender: "JR",
            text: "Ramesh has arrived at your location! 🛺\n\n🔑 Please share the OTP 3567 with Ramesh to start the ride.",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
      }, 1500);

      // Automatically shift back to Ramesh after 6500ms (enough time to read)
      setTimeout(() => {
        setActiveTab("ramesh");
        showToast("🔄 Auto-Shift: Switched to Ramesh to enter OTP from Priya!");
        setStep(RideStep.OTP_INPUT_GLOW);
        
        // Stagger JR OTP verify prompt after 1500ms on Ramesh's side
        setTimeout(() => {
          setRameshMessages((prev) => [
            ...prev,
            {
              id: generateUniqueId("jr_otp_prompt"),
              sender: "JR",
              text: "Priya will share her OTP to begin. Tap 'Verify OTP 3567' once received.",
              timestamp: formatTime(),
              type: "text"
            }
          ]);
        }, 1500);
      }, 6500);
    }, 2000);
  };

  // Ramesh enters OTP 3567
  const handleRameshVerifyOTP = () => {
    if (step !== RideStep.OTP_INPUT_GLOW) return;

    addDbLog("VERIFY", "OTP 3567 matches. Session verified successfully.");
    setStep(RideStep.RIDE_STARTED);

    // Stagger the JR success message to make it feel authenticated
    setTimeout(() => {
      setRameshMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("jr_otp_verified"),
          sender: "JR",
          text: "Ride has Started! 🛺🟢\n\nPlease activate your navigator to Prime Focus, Khar.",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
    }, 1500);
  };

  // Ramesh clicks Start Navigation
  const handleRameshStartNavigation = () => {
    if (step !== RideStep.RIDE_STARTED) return;

    setStep(RideStep.IN_TRANSIT);
    addDbLog("UPDATE", "rides SET status = 'IN_TRANSIT' WHERE id = 'JR-9902';");
    
    setRameshMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("d_navigating"),
        sender: "D",
        text: "Starting Google Maps navigation to Prime Focus, Khar. ETA 12 mins.",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    // Simulate travel to Prime Focus, Khar on map - slow progress to keep in sync with active chat
    setMapStage("to_destination");
    setMapProgress(0);

    if (travelIntervalRef.current) {
      clearInterval(travelIntervalRef.current);
    }

    travelIntervalRef.current = setInterval(() => {
      setMapProgress((prev) => {
        if (prev >= 80) {
          // Keep it at 80% until the user manually triggers End Ride via the growing button
          return 80;
        }
        return prev + 10;
      });
    }, 1500);

    // Dynamic conversation simulation after starting transit
    // Shift tab to customer after 3000ms
    setTimeout(() => {
      setActiveTab("priya");
      showToast("🔄 Auto-Shift: Switched to Priya (Customer view) as ride begins!");
      
      // Send transit start alert 1500ms after tab shift
      setTimeout(() => {
        setPriyaMessages((prev) => [
          ...prev,
          {
            id: generateUniqueId("jr_transit_msg_1"),
            sender: "JR",
            text: "You are on your way to Prime Focus, Khar Ride started at 18:55 - 20 mins away 🛺💨",
            timestamp: formatTime(),
            type: "text"
          }
        ]);
        setTransitState("waiting_for_traffic_query");
      }, 1500);
    }, 3000);
  };

  // Ride reaches Prime Focus, Khar
  const handleRideArrivedAtDestination = () => {
    setStep(RideStep.FARE_COLLECT);
    addDbLog("UPDATE", "rides SET status = 'ARRIVED_DESTINATION' WHERE id = 'JR-9902';");

    setRameshMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("jr_dest_arrived"),
        sender: "JR",
        text: "You have reached Prime Focus, Khar. Tap 'End Ride' below to complete the trip.",
        timestamp: formatTime(),
        type: "text"
      }
    ]);
  };

  // Ramesh clicks End Ride
  const handleRameshEndRide = () => {
    if (step !== RideStep.FARE_COLLECT) return;

    setStep(RideStep.RATE_CUSTOMER);
    addDbLog("UPDATE", "rides SET status = 'COMPLETED', fare = 185 WHERE id = 'JR-9902';");

    setRameshMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("jr_fare"),
        sender: "JR",
        text: "Check the Auto Meter and collect Total Fare + Rs 5 from the customer. 💵",
        timestamp: formatTime(),
        type: "text"
      },
      {
        id: generateUniqueId("jr_outstanding"),
        sender: "JR",
        text: "Thanks Ramesh for the Trip. Your total outstanding is Rs.1650",
        timestamp: formatTime(),
        type: "text"
      },
      {
        id: generateUniqueId("jr_rate_cust"),
        sender: "JR",
        text: "Please Rate the Customer Priya:",
        timestamp: formatTime(),
        type: "text"
      }
    ]);
  };

  // Ramesh rates Priya (4 stars is clicked)
  const handleRameshRateCustomer = (stars: number) => {
    if (step !== RideStep.RATE_CUSTOMER) return;

    setDbState((prev) => ({
      ...prev,
      customerRating: stars,
      outstandingBalance: prev.outstandingBalance // remains 1650 outstanding as specified
    }));
    addDbLog("INSERT", `customer_ratings (ride_id, rating) VALUES ('JR-9902', ${stars});`);

    setRameshMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("ramesh_rated_p"),
        sender: "D",
        text: `Rated Priya ${stars} stars!`,
        timestamp: formatTime(),
        type: "text"
      },
      {
        id: generateUniqueId("jr_ramesh_rate_done"),
        sender: "JR",
        text: "Thanks Ramesh for rating the customer.",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    // Automatically shift to Priya
    setTimeout(() => {
      setActiveTab("priya");
      showToast("🔄 Auto-Shift: Switched to Customer Priya for final payment and rating!");
      setStep(RideStep.CUSTOMER_PAY_RATE);

      setPriyaMessages((prev) => [
        ...prev,
        {
          id: generateUniqueId("jr_payment_p"),
          sender: "JR",
          text: "Hi Priya, please check the Auto Meter and pay + Rs 5 to Ramesh Directly. 💵",
          timestamp: formatTime(),
          type: "text"
        },
        {
          id: generateUniqueId("jr_rate_d"),
          sender: "JR",
          text: "Thanks Priya for the Trip. Please Rate Ramesh:",
          timestamp: formatTime(),
          type: "text"
        }
      ]);
    }, 1500);
  };

  // Priya rates Ramesh (4 stars is clicked)
  const handlePriyaRateDriver = (stars: number) => {
    if (step !== RideStep.CUSTOMER_PAY_RATE) return;

    setDbState((prev) => ({
      ...prev,
      driverRating: stars,
      totalTripsCompleted: prev.totalTripsCompleted + 1
    }));
    
    addDbLog("INSERT", `driver_ratings (ride_id, rating) VALUES ('JR-9902', ${stars});`);
    addDbLog("UPDATE", "users SET trips = trips + 1 WHERE id = 2;");

    setPriyaMessages((prev) => [
      ...prev,
      {
        id: generateUniqueId("priya_rated_d"),
        sender: "P",
        text: `Rated Ramesh ${stars} stars!`,
        timestamp: formatTime(),
        type: "text"
      },
      {
        id: generateUniqueId("jr_completed_thanks"),
        sender: "JR",
        text: "Thank you Priya for choosing JaldiRick! Your rating was submitted successfully. Have a beautiful day ahead! ✨",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    setStep(RideStep.COMPLETED);
    addDbLog("FINALIZE", "Ride JR-9902 successfully closed in database.");
  };

  // Reset booking simulator to NOT_STARTED
  const handleRestartBooking = () => {
    if (travelIntervalRef.current) {
      clearInterval(travelIntervalRef.current);
      travelIntervalRef.current = null;
    }
    setTransitState("not_started");
    setShowShareLocationBtn(false);
    setShowRameshShareLocationBtn(false);
    setStep(RideStep.NOT_STARTED);
    setCountdown(null);
    setMapStage("idle");
    setMapProgress(0);
    setDbState((prev) => ({
      ...prev,
      currentLocationName: null,
      currentLocationCoords: null,
      destinationName: null,
      driverRating: null,
      customerRating: null,
    }));
    
    setPriyaMessages([
      {
        id: "init_jr",
        sender: "JR",
        text: "Welcome back to JaldiRick (JR) 🛺! Ready to book another ride? Click 'Book Ride' below!",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    setRameshMessages([
      {
        id: "init_driver",
        sender: "JR",
        text: "Terminal reset. Standing by for next ride assignment...",
        timestamp: formatTime(),
        type: "text"
      }
    ]);

    setActiveTab("priya");
    addDbLog("RESET", "Cleared current ride records. Initialized new session.");
  };

  return (
    <div id="jaldirick-simulator-root" className="min-h-screen bg-[#E3E5E8] text-slate-800 flex flex-col font-sans selection:bg-emerald-500 selection:text-white pb-8">
      {/* Visual Toast Notification Overlay */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-[#00A884] text-white font-sans px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-emerald-400/30 animate-bounce">
          <Sparkles className="w-4 h-4 text-emerald-300 animate-spin" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Main Header Row */}
      <header className="bg-[#075E54] border-b border-[#00A884]/20 py-4 px-6 sticky top-0 z-40 shadow-md text-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#00A884] p-2 rounded-xl text-white shadow-md">
              <Compass className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                JaldiRick <span className="text-emerald-300 text-xs bg-emerald-950 px-2 py-0.5 rounded-full font-normal border border-emerald-800">WhatsApp Simulator</span>
              </h1>
              <p className="text-xs text-emerald-100/80">India's Quickest Auto Rickshaw Hailing System</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-[#0c1317]/40 p-1.5 rounded-xl border border-white/10">
            {/* Tab switchers */}
            <button 
              onClick={() => {
                setActiveTab("priya");
                addDbLog("NAVIGATE", "User manually switched view to Priya's Tab.");
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "priya" 
                  ? "bg-[#00A884] text-white shadow-md" 
                  : "text-emerald-100/70 hover:text-white"
              }`}
            >
              <img 
                src={CUSTOMER_PROFILE.avatar} 
                className="w-5 h-5 rounded-full object-cover border border-white/20"
                alt="Priya"
                referrerPolicy="no-referrer"
              />
              Priya (Customer)
            </button>

            <button 
              onClick={() => {
                setActiveTab("ramesh");
                addDbLog("NAVIGATE", "User manually switched view to Ramesh's Tab.");
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === "ramesh" 
                  ? "bg-[#ca8a04] text-white shadow-md" 
                  : "text-emerald-100/70 hover:text-white"
              }`}
            >
              <img 
                src={DRIVER_PROFILE.avatar} 
                className="w-5 h-5 rounded-full object-cover border border-white/20"
                alt="Ramesh"
                referrerPolicy="no-referrer"
              />
              Ramesh (Driver)
            </button>
          </div>
        </div>
      </header>

      {/* Centered Mobile Device Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 mt-6 flex justify-center items-start">
        
        {/* The High-Fidelity Mobile Device Frame */}
        <div className="w-full max-w-[375px] bg-[#111B21] rounded-[40px] p-3.5 border-[6px] border-slate-700 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] relative">
            
            {/* Phone Speaker & Camera Notch */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 h-5 w-32 bg-slate-800 rounded-b-2xl z-20 flex items-center justify-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-900"></div>
              <div className="w-10 h-1 bg-slate-900 rounded-full"></div>
            </div>

            {/* Mobile Content Screen Wrapper */}
            <div className="rounded-[28px] overflow-hidden bg-slate-900 flex flex-col relative border border-slate-800 h-[568px]">
              
              {/* Phone Status Bar */}
              <div className="bg-[#075E54] text-white/90 px-5 pt-4 pb-1 flex items-center justify-between text-[11px] font-sans shrink-0 select-none">
                <span className="font-semibold">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <div className="flex items-center gap-1.5">
                  <span>5G</span>
                  <div className="w-4 h-2 border border-white/60 rounded-sm p-px flex items-center">
                    <div className="h-full w-[85%] bg-white rounded-2xs"></div>
                  </div>
                </div>
              </div>

              {/* ACTIVE CHAT AREA - TOGGLED SMOOTHLY WITHOUT MOUNT/UNMOUNT FLICKER */}
              <div className="flex-1 min-h-0 w-full flex flex-col relative">
                <div className={`w-full h-full flex flex-col ${activeTab === "priya" ? "flex" : "hidden"}`}>
                  <WhatsAppChat
                  avatar="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%2300A884'/><circle cx='50' cy='40' r='18' fill='white'/><path d='M22 78 C22 62 34 54 50 54 C66 54 78 62 78 78' fill='none' stroke='white' stroke-width='6' stroke-linecap='round'/></svg>"
                  name="JaldiRick Customer"
                  status={step === RideStep.SEARCH_ANIL || step === RideStep.SEARCH_RAMESH ? "typing..." : "online"}
                  messages={priyaMessages}
                  inputValue={priyaInput}
                  onInputChange={setPriyaInput}
                  onSend={handlePriyaSend}
                   inputDisabled={
                    !(
                      (step === RideStep.ASK_LOCATION && priyaMessages.some(m => m.id.includes("jr_loc"))) ||
                      (step === RideStep.ASK_DESTINATION && priyaMessages.some(m => m.id.includes("jr_dest"))) ||
                      (step === RideStep.IN_TRANSIT && transitState === "waiting_for_traffic_query" && priyaMessages.some(m => m.id.includes("jr_transit")))
                    )
                  }
                  suggestedAction={
                    (step === RideStep.ASK_LOCATION && priyaMessages.some(m => m.id.includes("jr_loc"))) ? LOCATIONS.pickup.name :
                    (step === RideStep.ASK_DESTINATION && priyaMessages.some(m => m.id.includes("jr_dest"))) ? LOCATIONS.destination.name :
                    (step === RideStep.IN_TRANSIT && transitState === "waiting_for_traffic_query" && priyaMessages.some(m => m.id.includes("jr_transit"))) ? "Is there a lot of traffic ?" :
                    undefined
                  }
                  onSuggestedClick={(text) => {
                    setPriyaInput(text);
                  }}
                  customActionArea={
                    <>
                      {/* Book Ride Button inside chat if not started */}
                      {step === RideStep.NOT_STARTED && (
                        <div className="flex justify-center my-1.5">
                          <button
                            onClick={() => handlePriyaSend("Book Ride")}
                            className="bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-3 px-6 rounded-xl shadow-lg flex items-center gap-2 transform transition active:scale-95 glow-btn"
                          >
                            <Compass className="w-4 h-4 text-white" />
                            Book Ride
                          </button>
                        </div>
                      )}

                      {/* Share Location Button inside chat */}
                      {step === RideStep.WAIT_SHARE_LOCATION && 
                        showShareLocationBtn && 
                        priyaMessages.some(m => m.id.includes("jr_share")) &&
                        !priyaMessages.some(m => m.id.includes("p_loc")) && (
                        <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm space-y-2 max-w-[90%] mx-auto">
                          <p className="text-[11px] text-slate-600">JaldiRick requires GPS mapping approval to search nearest autos.</p>
                          <button
                            onClick={handlePriyaShareLocation}
                            className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition active:scale-95 glow-btn"
                          >
                            📍 Share Current Location
                          </button>
                        </div>
                      )}

                      {/* Searching Auto Timer Loader */}
                      {(step === RideStep.SEARCH_ANIL || step === RideStep.SEARCH_RAMESH) && countdown !== null && (
                        <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm max-w-[95%] mx-auto text-center space-y-2">
                          <div className="flex items-center justify-center gap-2">
                            <span className="relative flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                            </span>
                            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                              {step === RideStep.SEARCH_ANIL ? "Searching Auto: Anil" : "Searching Auto: Ramesh"}
                            </span>
                          </div>
                          
                          <div className="text-2xl font-bold font-mono text-slate-900">{countdown}s</div>
                          
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-amber-500 h-full transition-all duration-1000"
                              style={{ width: `${(countdown / 30) * 100}%` }}
                            ></div>
                          </div>

                          <button 
                            onClick={handleSkipTimer}
                            className="text-[10px] text-indigo-600 font-bold hover:underline"
                          >
                            ⏩ Fast-Forward 30s Search
                          </button>
                        </div>
                      )}

                      {/* Driver Ramesh Profile Card (Shown ONLY during tracking step) */}
                      {step === RideStep.CUSTOMER_TRACK && (
                        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-md max-w-[95%] mx-auto space-y-3.5 animate-fade-in mb-3">
                          {/* Driver Info Header with WhatsApp-style circular photo */}
                          <div className="flex items-center gap-3.5">
                            <img 
                              src={DRIVER_PROFILE.avatar} 
                              alt="Ramesh" 
                              className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 shadow-sm"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <div className="font-extrabold text-xs text-slate-900 font-sans">Driver Name : Ramesh</div>
                              <div className="flex flex-col gap-0.5 mt-0.5">
                                <span className="text-[10px] text-amber-500 font-bold flex items-center gap-1 font-sans">
                                  Rating of Ramesh: ★ {DRIVER_PROFILE.rating}
                                </span>
                                <span className="text-[9px] text-slate-500 font-semibold font-sans">
                                  No of Trips Completed : {dbState.totalTripsCompleted}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Communication/SOS buttons */}
                          <div className="grid grid-cols-3 gap-2">
                            <button 
                              onClick={() => showToast("📞 Calling Driver Ramesh...")}
                              className="flex flex-col items-center justify-center gap-0.5 py-1.5 bg-slate-50 hover:bg-slate-100 active:scale-95 transition-all rounded-lg border border-slate-200 text-[10px] font-bold text-slate-700"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Call</span>
                            </button>
                            <button 
                              onClick={() => showToast("💬 Chatting with Driver Ramesh...")}
                              className="flex flex-col items-center justify-center gap-0.5 py-1.5 bg-slate-50 hover:bg-slate-100 active:scale-95 transition-all rounded-lg border border-slate-200 text-[10px] font-bold text-slate-700"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                              <span>Chat</span>
                            </button>
                            <button 
                              onClick={() => showToast("🚨 Emergency SOS Alert Triggered! Help is on the way.")}
                              className="flex flex-col items-center justify-center gap-0.5 py-1.5 bg-rose-50 hover:bg-rose-100 active:scale-95 transition-all rounded-lg border border-rose-200 text-[10px] font-bold text-rose-700"
                            >
                              <AlertOctagon className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                              <span>SOS</span>
                            </button>
                          </div>

                          {/* Track Ramesh button */}
                          <button
                            onClick={() => setShowTrackingOptions(true)}
                            className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-extrabold text-[11px] py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 border border-emerald-500 glow-btn"
                          >
                            <Map className="w-3.5 h-3.5 text-white animate-bounce" />
                            <span>Track Ramesh</span>
                          </button>
                        </div>
                      )}

                      {/* Driver Rating Card (Shown ONLY during customer rate driver step) */}
                      {step === RideStep.CUSTOMER_PAY_RATE && (
                        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-md max-w-[95%] mx-auto space-y-3 animate-fade-in mb-3 text-center">
                          <div className="text-[11px] font-bold text-slate-800">Rate Driver Ramesh</div>
                          <div className="flex items-center justify-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((stars) => (
                              <button
                                key={stars}
                                onClick={() => handlePriyaRateDriver(stars)}
                                className={`p-1 rounded-full transition-all duration-150 ${
                                  stars === 4 
                                    ? "bg-amber-100 ring-1 ring-amber-400 scale-110 hover:bg-amber-200" 
                                    : "bg-slate-50 hover:bg-slate-100"
                                }`}
                                title={`Rate ${stars} Stars`}
                              >
                                <Star 
                                  className={`w-5 h-5 ${
                                    stars <= 4 ? "fill-amber-400 text-amber-500" : "text-slate-300"
                                  }`} 
                                />
                              </button>
                            ))}
                          </div>
                          <div className="text-[9px] text-slate-500 italic">Tap 4 stars to finish your ride simulation.</div>
                        </div>
                      )}

                      {/* Completed Restarter Button */}
                      {step === RideStep.COMPLETED && (
                        <div className="flex justify-center my-2">
                          <button
                            onClick={handleRestartBooking}
                            className="bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-3 px-6 rounded-xl shadow-lg flex items-center gap-2 transition active:scale-95 glow-btn"
                          >
                            <Compass className="w-4 h-4" />
                            Book Ride
                          </button>
                        </div>
                      )}
                    </>
                  }
                />
                </div>
                <div className={`w-full h-full flex flex-col ${activeTab === "ramesh" ? "flex" : "hidden"}`}>
                  <WhatsAppChat
                  avatar="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%23FFB300'/><circle cx='50' cy='40' r='18' fill='%23111B21'/><path d='M22 78 C22 62 34 54 50 54 C66 54 78 62 78 78' fill='none' stroke='%23111B21' stroke-width='6' stroke-linecap='round'/><path d='M35 24 L65 24 L60 29 L40 29 Z' fill='%23111B21'/></svg>"
                  name="JaldiRick Driver"
                  status="online"
                  messages={rameshMessages}
                  inputValue={rameshInput}
                  onInputChange={setRameshInput}
                  onSend={() => {}}
                  inputDisabled={true}
                  customActionArea={
                    <div className="space-y-3">
                      
                      {/* Driver Booking Request Prompt Card */}
                      {step === RideStep.DRIVER_PROMPT && countdown !== null && (
                        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-md max-w-[95%] mx-auto space-y-4 animate-fade-in relative overflow-hidden">
                          {/* Card Header with Ticking Timer */}
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <span className="text-[11px] font-bold text-[#128c7e] flex items-center gap-1.5 uppercase tracking-wide">
                              <span className="h-2 w-2 rounded-full bg-[#25d366] animate-ping"></span>
                              New Ride Assignment
                            </span>
                            <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 animate-pulse">
                              ⏱️ {countdown}s Left
                            </span>
                          </div>

                          {/* Customer Profile (Round Photo & Rating) */}
                          <div className="flex items-center gap-3.5">
                            <img 
                              src={CUSTOMER_PROFILE.avatar} 
                              alt="Priya" 
                              className="w-14 h-14 rounded-full object-cover border-2 border-[#128c7e] shadow-sm"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <div className="font-extrabold text-sm text-slate-900">Customer : {CUSTOMER_PROFILE.name}</div>
                              <div className="text-xs text-slate-500 font-medium mt-0.5">
                                Rating of Priya: <span className="text-amber-500 font-bold">★ {CUSTOMER_PROFILE.rating}</span>
                              </div>
                            </div>
                          </div>

                          {/* Pickup and Destination Details */}
                          <div className="space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-700">
                            <div>📍 <span className="font-bold text-slate-900">Pick Up Location :</span> Woodstock Juhu</div>
                            <div>🎯 <span className="font-bold text-slate-900">Destination :</span> Prime Focus, Khar</div>
                          </div>

                          {/* Buttons: Customer Location & Glowing Accept Ride */}
                          <div className="flex flex-col gap-2 pt-1">
                            <button 
                              onClick={() => setShowLocationOptions(true)}
                              className="w-full border border-slate-300 hover:bg-slate-50 text-slate-800 font-extrabold text-xs py-2.5 rounded-lg transition active:scale-95 flex items-center justify-center gap-1.5 shadow-sm"
                            >
                              📍 View Customer Location
                            </button>
                            <button
                              onClick={handleRameshAccept}
                              className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-extrabold text-sm py-3.5 rounded-xl transition active:scale-95 border-2 border-emerald-400 shadow-xl animate-pulse"
                              style={{
                                boxShadow: '0 0 15px rgba(0, 168, 132, 0.6)',
                              }}
                            >
                              Accept Ride 🛺
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Driver Accept Location Card */}
                      {step === RideStep.DRIVER_ACCEPT_LOCATION && 
                        showRameshShareLocationBtn && (
                        <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-md max-w-[95%] mx-auto text-center space-y-2">
                          <p className="text-[11px] text-slate-600">The customer wants to track your vehicle. Please share live GPS location.</p>
                          <button
                            onClick={handleRameshShareLocation}
                            className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition active:scale-95 glow-btn"
                          >
                            📍 Share Live Location
                          </button>
                        </div>
                      )}

                      {/* Arrived Location Button */}
                      {step === RideStep.DRIVER_ARRIVED_GLOW && (
                        <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-md max-w-[95%] mx-auto text-center space-y-2">
                          <p className="text-[11px] text-slate-600">You are near Woodstock Juhu. Let the customer know you have arrived.</p>
                          <button
                            onClick={handleRameshClickArrived}
                            className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition active:scale-95 border-2 border-amber-300 glow-btn"
                          >
                            🏁 Arrived Location
                          </button>
                        </div>
                      )}

                      {/* Verify OTP Button */}
                      {step === RideStep.OTP_INPUT_GLOW && (
                        <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-md max-w-[95%] mx-auto text-center space-y-3.5">
                          <p className="text-[11px] text-slate-600">Ask Priya for her starting passcode and tap below to authenticate.</p>
                          <button
                            onClick={handleRameshVerifyOTP}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-lg flex items-center justify-center gap-1.5 transition active:scale-95 border-2 border-indigo-400 glow-btn"
                          >
                            🔑 Verify OTP {dbState.otp}
                          </button>
                        </div>
                      )}

                      {/* Start Navigation Button */}
                      {step === RideStep.RIDE_STARTED && (
                        <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-md max-w-[95%] mx-auto text-center space-y-2">
                          <p className="text-[11px] text-slate-600">Passenger verified. Activate Google Maps navigation to start driving.</p>
                          <button
                            onClick={() => setShowNavigationOptions(true)}
                            className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition active:scale-95 border-2 border-amber-300 glow-btn"
                          >
                            🧭 Start Navigation
                          </button>
                        </div>
                      )}

                      {/* Transit indicator inside chat */}
                      {step === RideStep.IN_TRANSIT && (
                        <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm max-w-[95%] mx-auto text-center space-y-1.5">
                          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-800">
                            <Navigation className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                            <span>RIDE IN PROGRESS</span>
                          </div>
                          <div className="text-[10px] text-slate-500">Driving to Prime Focus, Khar ({mapProgress}%)</div>
                        </div>
                      )}

                      {/* End Ride Button */}
                      {step === RideStep.FARE_COLLECT && (
                        <div className="bg-white rounded-lg p-3.5 border border-slate-200 shadow-md max-w-[95%] mx-auto text-center space-y-2">
                          <p className="text-[11px] text-slate-600">You have arrived at the destination. Tap the growing button below to close billing.</p>
                          <motion.button
                            onClick={handleRameshEndRide}
                            animate={{ 
                              scale: [1, 1.05, 1],
                              boxShadow: [
                                "0 4px 6px -1px rgba(225, 29, 72, 0.2)",
                                "0 10px 15px -3px rgba(225, 29, 72, 0.4)",
                                "0 4px 6px -1px rgba(225, 29, 72, 0.2)"
                              ]
                            }}
                            transition={{ 
                              repeat: Infinity, 
                              duration: 1.6, 
                              ease: "easeInOut" 
                            }}
                            className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs py-3.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95 border-2 border-rose-400 shadow-md cursor-pointer select-none"
                          >
                            🏁 End Ride
                          </motion.button>
                        </div>
                      )}

                      {/* Driver Rating Customer Card */}
                      {step === RideStep.RATE_CUSTOMER && (
                        <div className="bg-white rounded-lg p-4 border border-slate-200 shadow-md max-w-[95%] mx-auto space-y-3.5 text-center">
                          <div className="text-xs font-bold text-slate-800">Please Rate Priya (Customer)</div>
                          <div className="flex items-center justify-center gap-2">
                            {[1, 2, 3, 4, 5].map((stars) => (
                              <button
                                key={stars}
                                onClick={() => handleRameshRateCustomer(stars)}
                                className={`p-1.5 rounded-full transition-all duration-150 ${
                                  stars === 4 
                                    ? "bg-amber-100 ring-2 ring-amber-400 scale-110 hover:bg-amber-200" 
                                    : "bg-slate-50 hover:bg-slate-100"
                                }`}
                                title={`Rate ${stars} Stars`}
                              >
                                <Star 
                                  className={`w-6 h-6 ${
                                    stars <= 4 ? "fill-amber-400 text-amber-500" : "text-slate-300"
                                  }`} 
                                />
                              </button>
                            ))}
                          </div>
                          <div className="text-[10px] text-slate-500 italic">Tap 4 stars (happy/good) to advance the flow.</div>
                        </div>
                      )}

                    </div>
                  }
                />
                </div>
              </div>

              {/* Option dialog for Priya's Current Location */}
              {showLocationOptions && (
                <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in font-sans">
                  <div className="bg-white rounded-2xl w-full max-w-[290px] overflow-hidden shadow-2xl border border-slate-200 p-4 space-y-4">
                    <div className="text-center space-y-1">
                      <div className="font-extrabold text-sm text-slate-900">📍 Priya's Current Location</div>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium">Choose how you want to open and navigate to the customer's pickup point.</p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setShowLocationOptions(false);
                          showToast("🗺️ Opening pickup location (Woodstock Juhu) in Google Maps...");
                          window.open("https://www.google.com/maps/search/?api=1&query=19.114788,72.830607", "_blank", "noopener,noreferrer");
                        }}
                        className="w-full bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                      >
                        <span>🗺️ Open in Google Maps</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowLocationOptions(false);
                          showToast("🛺 Opening pickup location (Woodstock Juhu) in JaldiRick App...");
                        }}
                        className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                      >
                        <span>🛺 Open in JaldiRick App</span>
                      </button>
                      <button
                        onClick={() => setShowLocationOptions(false)}
                        className="w-full border border-slate-300 hover:bg-slate-50 text-slate-600 font-bold text-xs py-2 rounded-lg transition active:scale-95 text-center mt-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Option dialog for Ride Navigation */}
              {showNavigationOptions && (
                <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in font-sans">
                  <div className="bg-white rounded-2xl w-full max-w-[290px] overflow-hidden shadow-2xl border border-slate-200 p-4 space-y-4">
                    <div className="text-center space-y-1">
                      <div className="font-extrabold text-sm text-slate-900">🧭 Start Navigation</div>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium font-sans">Choose how you want to open and navigate to the passenger's destination.</p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setShowNavigationOptions(false);
                          handleRameshStartNavigation();
                          showToast("🗺️ Opening navigation (Prime Focus, Khar) in Google Maps...");
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (position) => {
                                const { latitude, longitude } = position.coords;
                                window.open(`https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=19.072086,72.834964`, "_blank", "noopener,noreferrer");
                              },
                              (error) => {
                                console.error("Error getting location:", error);
                                window.open("https://www.google.com/maps/dir/?api=1&origin=My+Location&destination=19.072086,72.834964", "_blank", "noopener,noreferrer");
                              },
                              { enableHighAccuracy: true, timeout: 3000, maximumAge: 0 }
                            );
                          } else {
                            window.open("https://www.google.com/maps/dir/?api=1&origin=My+Location&destination=19.072086,72.834964", "_blank", "noopener,noreferrer");
                          }
                        }}
                        className="w-full bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                      >
                        <span>🗺️ Open in Google Maps</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowNavigationOptions(false);
                          handleRameshStartNavigation();
                          showToast("🛺 Opening navigation (Prime Focus, Khar) in JaldiRick App...");
                        }}
                        className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                      >
                        <span>🛺 Open in JaldiRick App</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowNavigationOptions(false);
                          handleRameshStartNavigation();
                        }}
                        className="w-full border border-slate-300 hover:bg-slate-50 text-slate-600 font-bold text-xs py-2 rounded-lg transition active:scale-95 text-center mt-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Option dialog for Tracking Driver */}
              {showTrackingOptions && (
                <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in font-sans">
                  <div className="bg-white rounded-2xl w-full max-w-[290px] overflow-hidden shadow-2xl border border-slate-200 p-4 space-y-4">
                    <div className="text-center space-y-1">
                      <div className="font-extrabold text-sm text-slate-900">🧭 Track Driver (Ramesh)</div>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium font-sans">Choose how you want to open and track the driver's current coordinates.</p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setShowTrackingOptions(false);
                          showToast("🗺️ Opening driver tracking in Google Maps...");
                          window.open("https://www.google.com/maps/search/?api=1&query=19.114788,72.830607", "_blank", "noopener,noreferrer");
                        }}
                        className="w-full bg-[#1a73e8] hover:bg-[#1557b0] text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                      >
                        <span>🗺️ Open in Google Maps</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowTrackingOptions(false);
                          showToast("🛺 Opening driver tracking in JaldiRick App...");
                        }}
                        className="w-full bg-[#00A884] hover:bg-[#075E54] text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
                      >
                        <span>🛺 Open in JaldiRick App</span>
                      </button>
                      <button
                        onClick={() => setShowTrackingOptions(false)}
                        className="w-full border border-slate-300 hover:bg-slate-50 text-slate-600 font-bold text-xs py-2 rounded-lg transition active:scale-95 text-center mt-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

      </main>
    </div>
  );
}
