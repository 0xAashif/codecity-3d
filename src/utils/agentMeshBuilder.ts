import * as THREE from 'three';
import type { AgentSpec, ThemeMode } from '../types/city';
import { createAgentBadgeSprite, createAgentDotSprite } from './cityTextures';

export type AgentRig = {
  group: THREE.Group;
  roleAccentMesh: THREE.Object3D;
  bodyMaterial: THREE.MeshStandardMaterial;
  accentMaterial: THREE.MeshStandardMaterial;
  badgeSprite: THREE.Sprite;
  dotSprite: THREE.Sprite;
  hitMesh: THREE.Mesh;
};

const ROLE_INITIAL: Record<AgentSpec['role'], string> = {
  ORCHESTRATOR: 'O',
  PLANNER: 'P',
  CODER: 'C',
  GRILL: 'G',
  SECURITY: 'S',
  RESEARCHER: 'R',
};

/**
 * Builds a composite 4-6 part procedural citizen rig for each of the 6 Agentic SDLC roles.
 * Every rig is pivoted at bottom-center (y = 0) so it sits cleanly on bridges/pads.
 */
export function buildAgentRig(agent: AgentSpec, theme: ThemeMode): AgentRig {
  const group = new THREE.Group();
  group.name = `agent-${agent.id}`;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(agent.color),
    roughness: 0.34,
    metalness: 0.55,
    emissive: new THREE.Color(agent.color),
    emissiveIntensity: theme === 'dark' ? 0.35 : 0.1,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x0f172a : 0x27272a,
    roughness: 0.72,
    metalness: 0.25,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(agent.accent),
    roughness: 0.18,
    metalness: 0.8,
    emissive: new THREE.Color(agent.color),
    emissiveIntensity: theme === 'dark' ? 0.95 : 0.38,
  });

  // Ground pedestal base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.14, 12), trimMat);
  base.position.y = 0.07;
  group.add(base);

  // Core chassis torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.78, 8), bodyMat);
  torso.position.y = 0.52;
  torso.castShadow = true;
  group.add(torso);

  // Head node
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), trimMat);
  head.position.y = 1.1;
  head.castShadow = true;
  group.add(head);

  // Unique silhouette accessory per role
  let roleAccentMesh: THREE.Object3D;

  switch (agent.role) {
    case 'ORCHESTRATOR': {
      // Halo crown floating above the head
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 10, 24), accentMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.48;
      group.add(crown);

      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
      jewel.position.set(0, 1.48, 0.38);
      group.add(jewel);
      roleAccentMesh = crown;
      break;
    }
    case 'CODER': {
      // Armored shoulders + dual tool pauldrons
      const shoulderGroup = new THREE.Group();
      const leftPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.34), accentMat);
      leftPad.position.set(-0.35, 0.78, 0);
      leftPad.rotation.z = 0.2;
      const rightPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.34), accentMat);
      rightPad.position.set(0.35, 0.78, 0);
      rightPad.rotation.z = -0.2;
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.16), trimMat);
      chestPlate.position.set(0, 0.65, 0.22);
      shoulderGroup.add(leftPad, rightPad, chestPlate);
      group.add(shoulderGroup);
      roleAccentMesh = shoulderGroup;
      break;
    }
    case 'PLANNER': {
      // Floating rotating diamond crystal + architectural collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.12, 6), trimMat);
      collar.position.y = 0.9;
      group.add(collar);

      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
      diamond.scale.set(0.85, 1.35, 0.85);
      diamond.position.y = 1.62;
      group.add(diamond);
      roleAccentMesh = diamond;
      break;
    }
    case 'GRILL': {
      // Glowing wrap visor + sensor fin (adversarial verifier)
      const visorGroup = new THREE.Group();
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.26), accentMat);
      visor.position.set(0, 1.12, 0.12);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.16), accentMat);
      fin.position.set(0, 1.38, -0.05);
      visorGroup.add(visor, fin);
      group.add(visorGroup);
      roleAccentMesh = visorGroup;
      break;
    }
    case 'SECURITY': {
      // Hexagonal shield crest floating forward + defensive orbiting halo
      const shieldGroup = new THREE.Group();
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.1, 6), accentMat);
      crest.rotation.x = Math.PI / 2;
      crest.position.set(0, 0.85, 0.36);
      const guardCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trimMat);
      guardCore.position.set(0, 0.85, 0.44);
      const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 6), accentMat);
      guardRing.rotation.x = Math.PI / 2;
      guardRing.position.set(0, 1.44, 0);
      shieldGroup.add(crest, guardCore, guardRing);
      group.add(shieldGroup);
      roleAccentMesh = shieldGroup;
      break;
    }
    case 'RESEARCHER': {
      // Tilted radar ring + scout antenna
      const radar = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 28), accentMat);
      ring.rotation.x = Math.PI / 2.6;
      ring.rotation.y = Math.PI / 7;
      ring.position.y = 1.1;
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), accentMat);
      dish.position.set(0.42, 1.24, 0);
      radar.add(ring, dish);
      group.add(radar);
      roleAccentMesh = radar;
      break;
    }
  }

  // Full crisp floating role pill sprite (shown zoomed in, hovered, selected, or solo-filtered)
  const badgeSprite = createAgentBadgeSprite(
    agent.displayRole,
    agent.name,
    agent.color,
    theme,
  );
  badgeSprite.position.set(0, 2.38, 0);
  group.add(badgeSprite);

  // Compact LOD dot marker (shown when zoomed out to prevent label collisions)
  const dotSprite = createAgentDotSprite(
    ROLE_INITIAL[agent.role],
    agent.color,
    theme,
  );
  dotSprite.position.set(0, 2.15, 0);
  dotSprite.visible = false;
  group.add(dotSprite);

  // Invisible hit proxy for smooth click-to-inspect raycasting
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 2.6, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.3;
  hitMesh.userData = { pickType: 'agent', agentId: agent.id };
  group.add(hitMesh);

  return {
    group,
    roleAccentMesh,
    bodyMaterial: bodyMat,
    accentMaterial: accentMat,
    badgeSprite,
    dotSprite,
    hitMesh,
  };
}
