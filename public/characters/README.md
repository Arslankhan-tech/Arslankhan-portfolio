# Hero character asset

`arslan-ai-studio-character.png` is the character image exported from the user's Google AI Studio character animator project.

The portfolio Hero uses this exact image with the accompanying shader-driven 2.5D animation pipeline in `src/three/aistudio/`.

This is not a rigged GLB model. Breathing, blinking, hair movement, subtle head deformation, cursor response, and camera movement are simulated with custom Three.js geometry maps and shaders. For true skeletal/facial animation, a separately rigged 3D model would be needed.
