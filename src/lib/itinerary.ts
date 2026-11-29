import type { ActionEtape } from "@/lib/supabase/types";

export interface ItineraryStepInput {
  action: ActionEtape;
  idStation: number;
  nbVelos: number;
}

export interface ItineraryStationState {
  id_station: number;
  nom: string;
  capacite: number;
  nb_velos_actuel: number;
}

export interface ItineraryValidationResult {
  simStations: Map<number, ItineraryStationState>;
  stepErrors: string[];
  conflictingStepIndices: Set<number>;
  taken: number;
  dropped: number;
  balanced: boolean;
  isRouteValid: boolean;
}

/**
 * Simulates an itinerary step-by-step and validates stock, truck capacity,
 * balance between taken and dropped bikes, and forbids taking and dropping
 * at the same station within one itinerary.
 */
export function simulateAndValidateItinerary(
  stations: ItineraryStationState[],
  etapes: ItineraryStepInput[],
  truckCap: number
): ItineraryValidationResult {
  const simStations = new Map(stations.map((s) => [s.id_station, { ...s }]));
  let simTruckLoad = 0;
  const stepErrors: string[] = [];
  const conflictingStepIndices = new Set<number>();

  // Track which actions are already used per station to forbid PRENDRE + DEPOSER on the same station.
  const stationActions = new Map<number, Map<ActionEtape, number[]>>();
  etapes.forEach((et, idx) => {
    let byAction = stationActions.get(et.idStation);
    if (!byAction) {
      byAction = new Map();
      stationActions.set(et.idStation, byAction);
    }
    const indices = byAction.get(et.action) ?? [];
    indices.push(idx);
    byAction.set(et.action, indices);
  });

  for (const [idStation, byAction] of stationActions.entries()) {
    const takeIdxs = byAction.get("PRENDRE") ?? [];
    const dropIdxs = byAction.get("DEPOSER") ?? [];
    if (takeIdxs.length > 0 && dropIdxs.length > 0) {
      const st = simStations.get(idStation);
      const stationLabel = st ? st.nom : `Station #${idStation}`;
      stepErrors.push(
        `${stationLabel} : impossible de prendre et déposer des vélos à la même station dans un même itinéraire.`
      );
      for (const idx of [...takeIdxs, ...dropIdxs]) {
        conflictingStepIndices.add(idx);
      }
    }
  }

  etapes.forEach((et, idx) => {
    const st = simStations.get(et.idStation);
    if (!st) {
      stepErrors.push(`Étape #${idx + 1} : station introuvable.`);
      conflictingStepIndices.add(idx);
      return;
    }
    if (et.nbVelos <= 0) {
      stepErrors.push(`Étape #${idx + 1} : quantité invalide.`);
      conflictingStepIndices.add(idx);
      return;
    }
    if (et.action === "PRENDRE") {
      if (st.nb_velos_actuel < et.nbVelos) {
        stepErrors.push(
          `Étape #${idx + 1} (${st.nom}) : impossible de prendre ${et.nbVelos} vélo(s), seulement ${st.nb_velos_actuel}/${st.capacite} disponible(s).`
        );
        conflictingStepIndices.add(idx);
      } else if (simTruckLoad + et.nbVelos > truckCap) {
        stepErrors.push(
          `Étape #${idx + 1} : le camion (${truckCap} places) ne peut pas charger ${simTruckLoad + et.nbVelos} vélos.`
        );
        conflictingStepIndices.add(idx);
      } else {
        st.nb_velos_actuel -= et.nbVelos;
        simTruckLoad += et.nbVelos;
      }
    } else {
      const freeSlots = st.capacite - st.nb_velos_actuel;
      if (freeSlots < et.nbVelos) {
        stepErrors.push(
          `Étape #${idx + 1} (${st.nom}) : impossible de déposer ${et.nbVelos} vélo(s), seulement ${freeSlots} place(s) libre(s) (${st.nb_velos_actuel}/${st.capacite}).`
        );
        conflictingStepIndices.add(idx);
      } else if (simTruckLoad < et.nbVelos) {
        stepErrors.push(
          `Étape #${idx + 1} (${st.nom}) : le camion ne contient que ${simTruckLoad} vélo(s) à ce moment.`
        );
        conflictingStepIndices.add(idx);
      } else {
        st.nb_velos_actuel += et.nbVelos;
        simTruckLoad -= et.nbVelos;
      }
    }
  });

  const taken = etapes
    .filter((e) => e.action === "PRENDRE")
    .reduce((a, b) => a + b.nbVelos, 0);
  const dropped = etapes
    .filter((e) => e.action === "DEPOSER")
    .reduce((a, b) => a + b.nbVelos, 0);
  const balanced = etapes.length > 0 && taken === dropped;
  const isRouteValid = balanced && stepErrors.length === 0;

  return {
    simStations,
    stepErrors,
    conflictingStepIndices,
    taken,
    dropped,
    balanced,
    isRouteValid,
  };
}

/**
 * Picks non-conflicting default steps when opening the itinerary builder.
 */
export function buildDefaultItinerarySteps(
  stations: ItineraryStationState[]
): ItineraryStepInput[] {
  if (stations.length === 0) return [];
  const takeStation =
    stations.find((s) => s.nb_velos_actuel > 0) ?? stations[0];
  if (stations.length === 1) {
    return [
      {
        action: "PRENDRE",
        idStation: takeStation.id_station,
        nbVelos: Math.max(1, Math.min(2, takeStation.nb_velos_actuel || 1)),
      },
    ];
  }
  const dropStation =
    stations.find(
      (s) =>
        s.id_station !== takeStation.id_station &&
        s.nb_velos_actuel < s.capacite
    ) ?? stations.find((s) => s.id_station !== takeStation.id_station)!;

  return [
    {
      action: "PRENDRE",
      idStation: takeStation.id_station,
      nbVelos: 2,
    },
    {
      action: "DEPOSER",
      idStation: dropStation.id_station,
      nbVelos: 2,
    },
  ];
}
