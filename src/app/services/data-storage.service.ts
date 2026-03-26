import { Injectable } from '@angular/core';
import { openDB } from 'idb';
import { CreateImageRequest, ProviderName } from './image-generation/image-generation.models';
import { CharacterSetting } from '../shared-components/character-panel/character-panel.component';
import { ReferenceImageSetting } from '../shared-components/reference-image-panel/reference-image-panel.component';
import { InstructionPrompt } from '../shared-components/system-prompt-select/instruction-prompt.model';
import { ExamplePrompt } from '../shared-components/example-chips/example-prompt.model';

export type PromptType =
  | 'IMAGE_CREATE'
  | 'CHARACTER_SHEET'
  | 'IMAGE_EDIT'
  | 'VIDEO_CREATE'
  | 'FACE_CREATE';

export const PROMPT_TYPE_LABELS: Record<PromptType, string> = {
  IMAGE_CREATE: 'Image Create',
  CHARACTER_SHEET: 'Character Sheet',
  FACE_CREATE: 'Face Create',
  IMAGE_EDIT: 'Image Edit',
  VIDEO_CREATE: 'Video Create',
};

export type UserMediaType = 'REFERENCE' | 'CHARACTER';

export interface UserMedia {
  id: string;
  mimeType: string;
  type: UserMediaType;
  createdAt: number;
  mediaType: MediaType;
}

export type MediaType = 'IMAGE' | 'VIDEO';

export interface MediaItem {
  id: string;
  mimeType: string;
  mediaType: MediaType;
  createdAt: number;
}

export interface PromptRecord {
  id: string;
  type: PromptType;
  request: CreateImageRequest;
  media: MediaItem[];
  createdAt: number;
  settings?: PromptSettings;
  fromPromptId?: string;
}

export interface PromptSettings {
  characterSetting?: CharacterSetting;
  referenceSettings?: ReferenceImageSetting;
  instructionPrompt?: InstructionPrompt;
}

export interface ProviderSettings {
  provider: ProviderName;
  apiKey: string;
}

const DB_NAME = 'open-creator-studio-data';
const PROMPTS_STORE = 'prompts';
const USER_MEDIA_STORE = 'user-media';
const PROVIDER_SETTINGS_STORE = 'provider-settings';
const INSTRUCTION_PROMPTS_STORE = 'instruction-prompts';
const EXAMPLE_PROMPTS_STORE = 'example-prompts';
const APP_SETTINGS_STORE = 'app-settings';
const DB_VERSION = 1;

@Injectable({
  providedIn: 'root',
})
export class DataStorageService {
  private dbPromise = openDB(DB_NAME, DB_VERSION, {
    blocked() {
      console.warn('IndexedDB upgrade blocked — close other tabs using this app and reload.');
    },
    upgrade(db) {
      const promptsStore = db.createObjectStore(PROMPTS_STORE, { keyPath: 'id' });
      promptsStore.createIndex('createdAt', 'createdAt');

      const userMediaStore = db.createObjectStore(USER_MEDIA_STORE, { keyPath: 'id' });
      userMediaStore.createIndex('type', 'type');

      db.createObjectStore(PROVIDER_SETTINGS_STORE, { keyPath: 'provider' });

      const instructionStore = db.createObjectStore(INSTRUCTION_PROMPTS_STORE, { keyPath: 'id' });
      instructionStore.createIndex('type', 'type');

      const exampleStore = db.createObjectStore(EXAMPLE_PROMPTS_STORE, { keyPath: 'id' });
      exampleStore.createIndex('type', 'type');

      db.createObjectStore(APP_SETTINGS_STORE, { keyPath: 'key' });
    },
  });

  async isFirstRun(): Promise<boolean> {
    const db = await this.dbPromise;
    const entry = await db.get(APP_SETTINGS_STORE, 'initialized');
    return !entry;
  }

  async markInitialized(): Promise<void> {
    const db = await this.dbPromise;
    await db.put(APP_SETTINGS_STORE, { key: 'initialized', value: true });
  }

  async savePrompt(record: PromptRecord): Promise<void> {
    const db = await this.dbPromise;
    await db.put(PROMPTS_STORE, record);
  }

  async getPrompt(id: string): Promise<PromptRecord | undefined> {
    const db = await this.dbPromise;
    return db.get(PROMPTS_STORE, id);
  }

  async getAllPrompts(): Promise<PromptRecord[]> {
    const db = await this.dbPromise;
    const all = await db.getAllFromIndex(PROMPTS_STORE, 'createdAt');
    return all.reverse();
  }

  async getPromptsByType(type: PromptType): Promise<PromptRecord[]> {
    const all = await this.getAllPrompts();
    return all.filter((p) => p.type === type);
  }

  async deletePrompt(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(PROMPTS_STORE, id);
  }

  async saveUserMedia(userMedia: UserMedia): Promise<void> {
    const db = await this.dbPromise;
    await db.put(USER_MEDIA_STORE, userMedia);
  }

  async getAllUserMedia(): Promise<UserMedia[]> {
    const db = await this.dbPromise;
    return db.getAll(USER_MEDIA_STORE);
  }

  async getUserMediaByType(type: UserMediaType): Promise<UserMedia[]> {
    const db = await this.dbPromise;
    return db.getAllFromIndex(USER_MEDIA_STORE, 'type', type);
  }

  async deleteUserMedia(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(USER_MEDIA_STORE, id);
  }

  async saveProviderSettings(settings: ProviderSettings): Promise<void> {
    const db = await this.dbPromise;
    await db.put(PROVIDER_SETTINGS_STORE, settings);
  }

  async getProviderSettings(provider: ProviderName): Promise<ProviderSettings | undefined> {
    const db = await this.dbPromise;
    return db.get(PROVIDER_SETTINGS_STORE, provider);
  }

  async getAllProviderSettings(): Promise<ProviderSettings[]> {
    const db = await this.dbPromise;
    return db.getAll(PROVIDER_SETTINGS_STORE);
  }

  async saveInstructionPrompt(prompt: InstructionPrompt): Promise<void> {
    const db = await this.dbPromise;
    await db.put(INSTRUCTION_PROMPTS_STORE, prompt);
  }

  async getInstructionPromptsByType(type: PromptType): Promise<InstructionPrompt[]> {
    const db = await this.dbPromise;
    return db.getAllFromIndex(INSTRUCTION_PROMPTS_STORE, 'type', type);
  }

  async getAllInstructionPrompts(): Promise<InstructionPrompt[]> {
    const db = await this.dbPromise;
    return db.getAll(INSTRUCTION_PROMPTS_STORE);
  }

  async deleteInstructionPrompt(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(INSTRUCTION_PROMPTS_STORE, id);
  }

  async saveExamplePrompt(prompt: ExamplePrompt): Promise<void> {
    const db = await this.dbPromise;
    await db.put(EXAMPLE_PROMPTS_STORE, prompt);
  }

  async getExamplePromptsByType(type: PromptType): Promise<ExamplePrompt[]> {
    const db = await this.dbPromise;
    return db.getAllFromIndex(EXAMPLE_PROMPTS_STORE, 'type', type);
  }

  async getAllExamplePrompts(): Promise<ExamplePrompt[]> {
    const db = await this.dbPromise;
    return db.getAll(EXAMPLE_PROMPTS_STORE);
  }

  async deleteExamplePrompt(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete(EXAMPLE_PROMPTS_STORE, id);
  }
}
