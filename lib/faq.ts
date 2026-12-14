import data from '../data/faq.json';
import { DEFAULT_SETUP, faqAsText as toText } from './setup';

export type Faq = { id: string; q: string; a: string; tags: string[] };

/** The built-in example business (Toledo Bike Repair). Staff can replace it on /admin → Bot setup. */
export const BUSINESS: string = data.business;
export const FAQS: Faq[] = data.faqs;

/** The example FAQ as plain text, the way it is given to the AI. */
export function faqAsText(): string {
  return toText(DEFAULT_SETUP.faqs);
}
