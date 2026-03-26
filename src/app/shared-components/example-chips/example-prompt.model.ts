import { PromptType } from '../../services/data-storage.service';

export interface ExamplePrompt {
  id: string;
  title: string;
  prompt: string;
  type: PromptType;
}
