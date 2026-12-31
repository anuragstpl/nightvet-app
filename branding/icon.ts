// App icon subject: a puppy in a cone with a bandage on its head, wagging anyway.
import * as THREE from "three";
import { INK, loadModel } from "../src/cast";
import { Pet } from "../src/world";
import { num, q, stage } from "./icon-kit";

const species = q.get("species") ?? "dog";
const base = await loadModel(`/models/${species}.glb`);
const pet = new Pet(base, species, num("seed", 0));
for (const part of (q.get("show") ?? "cone,bandage").split(",").filter(Boolean)) pet.show(part, true);
pet.play(q.get("clip") ?? "happy");
pet.mixer.update(0.02);
pet.mixer.update(num("t", 0.4));
pet.root.rotation.y = num("ry", 0.45);
pet.root.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(pet.root);
const c = box.getCenter(new THREE.Vector3());
const size = box.getSize(new THREE.Vector3());
const d = Math.max(size.x, size.y) * num("dist", 2.6);
const st = stage(INK, { pos: [c.x, c.y + d * 0.35, c.z + d], at: [c.x, c.y, c.z], fov: 30 });
st.scene.add(pet.root);
st.render();
