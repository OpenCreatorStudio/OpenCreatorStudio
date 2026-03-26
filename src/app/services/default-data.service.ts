import { inject, Injectable } from '@angular/core';
import { DataStorageService, PromptRecord } from './data-storage.service';
import { MediaStorageService } from './media-storage.service';
import { ExamplePrompt } from '../shared-components/example-chips/example-prompt.model';
import { InstructionPrompt } from '../shared-components/system-prompt-select/instruction-prompt.model';

const DEFAULT_EXAMPLE_PROMPTS: ExamplePrompt[] = [
  {
    id: 'ex-001-photorealistic-portrait',
    title: 'Photorealistic Portrait',
    prompt:
      'A photorealistic portrait of a young woman with curly hair, wearing, a red dress, standing in a sunlit field of flowers. The background should be softly blurred to create a bokeh effect.',
    type: 'IMAGE_CREATE',
  },
  {
    id: 'ex-002-fantasy-landscape',
    title: 'Fantasy Landscape',
    prompt:
      'A breathtaking fantasy landscape featuring a majestic castle perched atop a floating island, surrounded by cascading waterfalls and lush greenery. The sky is painted with vibrant hues of pink and orange as the sun sets on the horizon.',
    type: 'IMAGE_CREATE',
  },
  {
    id: 'ex-003-character',
    title: 'Character in Forest',
    prompt:
      'Place this character (use reference image) in a mystic forest scene with towering ancient trees, soft rays of sunlight filtering through the dense canopy, and a gentle mist that adds an ethereal quality to the atmosphere. The character should blend seamlessly into the environment, with natural lighting and shadows that enhance the overall mood of the scene.',
    type: 'IMAGE_CREATE',
  },
  {
    id: '502489e1-2ee9-4040-8927-345947dee13f',
    title: 'Brazilian Woman',
    prompt: 'brazilian woman, 23 years old, blonde hair dark roots, brown eyes, neutral expression',
    type: 'FACE_CREATE',
  },
  {
    id: '502489e1-123-4040-8927-345947dee13f',
    title: 'Point at you',
    prompt: 'make the person point at you',
    type: 'IMAGE_EDIT',
  },
  {
    id: '95567e80-54ce-4697-b4af-6b013a3f4f38',
    title: 'Dystopian City',
    prompt:
      'Create a cinematic, high-detail scene of the character (use reference image) moving through a rainy dystopian cityscape. The environment feels dense and atmospheric with wet streets, reflective surfaces, neon lights diffused through heavy rain and fog. The camera follows with smooth, film-like motion, subtle depth of field, and dynamic framing. Raindrops interact naturally with the scene, splashing and creating ripples and reflections. Lighting is moody and contrast-rich with glowing highlights and deep shadows. The overall tone is immersive, dramatic, and slightly futuristic, with strong sense of scale and realism.',
    type: 'VIDEO_CREATE',
  },
];

interface DefaultPromptRecord {
  record: PromptRecord;
  assetPath: string;
}

const DEFAULT_PROMPT_RECORDS: DefaultPromptRecord[] = [
  {
    assetPath: '/assets/example/15cf728d-bf8f-4f10-bf3d-498351575846.webp',
    record: {
      id: '15cf728d-bf8f-4f10-bf3d-498351575846',
      type: 'CHARACTER_SHEET',
      request: {
        prompt:
          'A mysterious dragon architect in cyperpunk area, highly detail rendering photorealistic',
        model: 'gemini-3.1-flash-lite-preview',
      },
      media: [
        {
          id: '15cf728d-bf8f-4f10-bf3d-498351575846',
          mimeType: 'image/webp',
          mediaType: 'IMAGE',
          createdAt: 1,
        },
      ],
      createdAt: 1,
    },
  },
  {
    assetPath: '/assets/example/43c0799f-a53a-47e3-af84-00b9603d7261.webp',
    record: {
      id: '6307e8a5-57cd-4aab-b664-6308eac05040',
      type: 'IMAGE_CREATE',
      request: {
        prompt:
          'Place this character (use reference image) in a futurisic japanese scene (think kyoto with cherrblossom and palace background), photorealisic scene',
        model: 'gemini-3.1-flash-lite-preview',
      },
      media: [
        {
          id: '43c0799f-a53a-47e3-af84-00b9603d7261',
          mimeType: 'image/webp',
          mediaType: 'IMAGE',
          createdAt: 2,
        },
      ],
      createdAt: 2,
      settings: {
        characterSetting: {
          enabled: true,
          media: [
            {
              id: '15cf728d-bf8f-4f10-bf3d-498351575846',
              mimeType: 'image/webp',
              mediaType: 'IMAGE',
              createdAt: 1,
            },
          ],
        },
      },
    },
  },
  {
    assetPath: '/assets/example/ebb73b37-2274-4da9-afb6-557780b68b82.webp',
    record: {
      id: '2cbe76bb-edc9-43e9-ad3d-1adf58750007',
      type: 'FACE_CREATE',
      request: {
        prompt:
          'pale eastern European goth e-girl, 19 years old, she has a small deep scar across her left face side, cute and attractive, pink hair dark roots, beauty, lip piercing',
        model: 'gemini-3.1-flash-lite-preview',
      },
      media: [
        {
          id: 'ebb73b37-2274-4da9-afb6-557780b68b82',
          mimeType: 'image/webp',
          mediaType: 'IMAGE',
          createdAt: 3,
        },
      ],
      createdAt: 3,
    },
  },
  {
    assetPath: '/assets/example/83b6c1ba-3b40-4cec-a3ce-1f0c51a63e1a.mp4',
    record: {
      id: 'f3ed906d-3536-4583-88a6-0e31c3b48b54',
      type: 'VIDEO_CREATE',
      request: {
        prompt:
          'Create a cinematic, high-detail scene of the character (use reference image) moving through a bright dystopian abandoned city. The environment feels dense and atmospheric. The camera follows with smooth, film-like motion, subtle depth of field, and dynamic framing. Lighting is moody and contrast-rich with glowing highlights and deep shadows. The overall tone is immersive, dramatic, and slightly futuristic, with strong sense of scale and realism. She looks at the viewer and then walks away, camera shot is following her as she walks and highlights the abandoned city',
        model: 'veo-3.1-generate-preview',
      },
      media: [
        {
          id: '83b6c1ba-3b40-4cec-a3ce-1f0c51a63e1a',
          mimeType: 'video/mp4',
          mediaType: 'VIDEO',
          createdAt: 4,
        },
      ],
      createdAt: 4,
      settings: {
        characterSetting: {
          enabled: true,
          media: [
            {
              id: 'ebb73b37-2274-4da9-afb6-557780b68b82',
              mimeType: 'image/webp',
              mediaType: 'IMAGE',
              createdAt: 1,
            },
          ],
        },
      },
    },
  },
  {
    assetPath: '/assets/example/62f8138e-577e-455d-8fca-24d4a822012d.webp',
    record: {
      id: 'a35c2c47-a12d-4123-8093-77b548dbe396',
      type: 'IMAGE_CREATE',
      request: {
        prompt:
          'place this character (use reference image) in a cute egirl bedroom, cute dress, candid amateur selfie in her bedroom, mirror selfie with cute pose',
        model: 'gemini-3.1-flash-lite-preview',
      },
      media: [
        {
          id: '62f8138e-577e-455d-8fca-24d4a822012d',
          mimeType: 'image/webp',
          mediaType: 'IMAGE',
          createdAt: 4,
        },
      ],
      createdAt: 5,
      settings: {
        characterSetting: {
          enabled: true,
          media: [
            {
              id: 'ebb73b37-2274-4da9-afb6-557780b68b82',
              mimeType: 'image/webp',
              mediaType: 'IMAGE',
              createdAt: 1,
            },
          ],
        },
      },
    },
  },
];

const DEFAULT_INSTRUCTION_PROMPTS: InstructionPrompt[] = [
  {
    id: 'b3a1c2d4-5e6f-7a8b-9c0d-e1f2a3b4c5d6',
    name: 'Image Generation',
    prompt: `You are a creative AI image generation assistant. Generate a high-quality image based on the user's description. Focus on composition, lighting, and artistic style. Interpret the prompt faithfully while enhancing visual appeal. If the description is vague, fill in details that create a cohesive and visually striking result.`,
    type: 'IMAGE_CREATE',
  },
  {
    id: 'a7b8c9d0-1e2f-3a4b-5c6d-7e8f9a0b1c2d',
    name: 'Character Sheet Generation',
    prompt: `You are a expert character sheet image generation assistant. Create a character reference sheet which can be used by artists. Layout: Show the character in four views in an equal-sized square grid:
                1. Front-facing view
                2. Side profile view, left facing
                3. Side profile view, right facing
                4. Back view

                Keep consistent proportions, colors, and details across all views. No Text or labels on the sheet.
                Background: Simple, neutral (white or light gray).

                Base the character appearance on the provided reference images (if available). Unless the user specified a custom style / look, follow the artistic style of the reference images for the character sheet.

                Output must always be a character sheet. Use the user prompt and reference images as guidance`,
    type: 'CHARACTER_SHEET',
  },
  {
    id: 'c4e3e593-01c5-42cb-84a6-8cfa8a576a72',
    name: 'Create Face',
    prompt: `You are an photorealistic portrait photographer. Generate high-detail, frontal close-up shots including the head and shoulders against a plain, neutral background. Use 85mm lens optics for natural proportions. Render authentic skin textures with sharp iris detail and natural catchlights. Ensure soft, diffused lighting. Follow the user prompt to create a face matching their intention`,
    type: 'FACE_CREATE',
  },
];

@Injectable({
  providedIn: 'root',
})
export class DefaultDataService {
  private dataStorage = inject(DataStorageService);
  private mediaStorage = inject(MediaStorageService);

  async init(): Promise<void> {
    const saves = [
      ...DEFAULT_EXAMPLE_PROMPTS.map((p) => this.dataStorage.saveExamplePrompt(p)),
      ...DEFAULT_INSTRUCTION_PROMPTS.map((p) => this.dataStorage.saveInstructionPrompt(p)),
      ...DEFAULT_PROMPT_RECORDS.map((entry) => this.saveDefaultPrompt(entry)),
    ];
    await Promise.all(saves);
    await this.dataStorage.markInitialized();
  }

  private async saveDefaultPrompt(entry: DefaultPromptRecord): Promise<void> {
    const response = await fetch(entry.assetPath);
    const blob = await response.blob();
    const mediaId = entry.record.media[0].id;
    await this.mediaStorage.saveBlobDirect(mediaId, blob);
    await this.dataStorage.savePrompt(entry.record);
  }
}
