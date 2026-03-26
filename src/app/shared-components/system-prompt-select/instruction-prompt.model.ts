import { PromptType } from '../../services/data-storage.service';

export interface InstructionPrompt {
  id: string;
  name: string;
  prompt: string;
  type: PromptType;
}
