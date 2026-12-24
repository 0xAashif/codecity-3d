import type {
  BuildingLayout,
  CityLayout,
  DistrictLayout,
  EdgeLayout,
  RepoPreset,
} from '../types/city';

/**
 * Deterministic procedural layout engine turning a codebase dependency graph
 * into hexagonal/stepped district pads, LOC-scaled buildings, and curved 3D bridges.
 */
export function buildCityLayout(preset: RepoPreset): CityLayout {
  const folderCount = Math.max(preset.folders.length, 1);
  const ringRadius = 11.2;

  const districts: DistrictLayout[] = [];
  const districtById: Record<string, DistrictLayout> = {};

  preset.folders.forEach((folder, idx) => {
    const angle = (idx / folderCount) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * ringRadius;
    const z = Math.sin(angle) * ringRadius;
    const district: DistrictLayout = {
      folder,
      x: round2(x),
      z: round2(z),
      radius: 5.4,
      height: 0.72,
    };
    districts.push(district);
    districtById[folder.id] = district;
  });

  const incomingCounts: Record<string, number> = {};
  const outgoingCounts: Record<string, number> = {};
  preset.files.forEach((file) => {
    incomingCounts[file.id] = 0;
    outgoingCounts[file.id] = 0;
  });
  preset.edges.forEach((edge) => {
    outgoingCounts[edge.from] = (outgoingCounts[edge.from] ?? 0) + 1;
    incomingCounts[edge.to] = (incomingCounts[edge.to] ?? 0) + 1;
  });

  const buildings: BuildingLayout[] = [];
  const buildingById: Record<string, BuildingLayout> = {};

  preset.folders.forEach((folder) => {
    const district = districtById[folder.id];
    const filesInFolder = preset.files.filter((f) => f.folderId === folder.id);
    const localCount = Math.max(filesInFolder.length, 1);

    filesInFolder.forEach((file, localIdx) => {
      // Arrange files in an intentional miniature architectural cluster inside the hex pad
      const localAngle =
        (localIdx / localCount) * Math.PI * 2 + Math.PI / 6;
      const localRadius = localCount === 1 ? 0 : 2.35;
      const x = district.x + Math.cos(localAngle) * localRadius;
      const z = district.z + Math.sin(localAngle) * localRadius;

      const locFactor = Math.max(0.7, Math.min(2.6, file.loc / 240));
      const complexityFactor = 1 + (file.complexity - 3) * 0.14;
      const height = round2(Math.max(2.2, Math.min(9.5, 2.2 + locFactor * 2.1 * complexityFactor)));
      const width = round2(1.45 + (file.complexity >= 7 ? 0.35 : 0.08));
      const depth = round2(1.4 + (file.loc >= 400 ? 0.32 : 0.05));
      const tiers = file.complexity >= 8 ? 3 : file.complexity >= 5 ? 2 : 1;

      const layout: BuildingLayout = {
        file,
        x: round2(x),
        y: district.height,
        z: round2(z),
        width,
        depth,
        height,
        tiers,
        districtX: district.x,
        districtZ: district.z,
        incomingCount: incomingCounts[file.id] ?? 0,
        outgoingCount: outgoingCounts[file.id] ?? 0,
      };

      buildings.push(layout);
      buildingById[file.id] = layout;
    });
  });

  const edges: EdgeLayout[] = [];
  preset.edges.forEach((edge, idx) => {
    const source = buildingById[edge.from];
    const target = buildingById[edge.to];
    if (!source || !target) return;

    const startY = source.y + Math.min(source.height * 0.45, 2.6);
    const endY = target.y + Math.min(target.height * 0.45, 2.6);
    const midX = (source.x + target.x) * 0.5;
    const midZ = (source.z + target.z) * 0.5;
    const dx = target.x - source.x;
    const dz = target.z - source.z;
    const dist = Math.hypot(dx, dz);

    // Subtle lateral arch offset so parallel bridges never overlap
    const lateralScale = dist > 0.01 ? ((idx % 2 === 0 ? 1 : -1) * Math.min(1.1, dist * 0.06)) / dist : 0;
    const ctrlX = midX - dz * lateralScale;
    const ctrlZ = midZ + dx * lateralScale;
    const archHeight = Math.max(startY, endY) + Math.min(5.2, 1.35 + dist * 0.16);

    edges.push({
      edge,
      points: [
        [round2(source.x), round2(startY), round2(source.z)],
        [
          round2(source.x + (ctrlX - source.x) * 0.5),
          round2(archHeight * 0.85),
          round2(source.z + (ctrlZ - source.z) * 0.5),
        ],
        [
          round2(ctrlX),
          round2(archHeight),
          round2(ctrlZ),
        ],
        [
          round2(target.x + (ctrlX - target.x) * 0.5),
          round2(archHeight * 0.85),
          round2(target.z + (ctrlZ - target.z) * 0.5),
        ],
        [round2(target.x), round2(endY), round2(target.z)],
      ],
    });
  });

  return {
    districts,
    buildings,
    edges,
    boundsRadius: ringRadius + 6,
    buildingById,
    districtById,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
