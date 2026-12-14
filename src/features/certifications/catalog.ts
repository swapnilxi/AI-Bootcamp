import { aiPractitioner } from "./data/aws-ai-practitioner";
import { mlEngineer } from "./data/aws-ml-engineer";

export const certifications = [aiPractitioner, mlEngineer];

export function getCertification(slug: string) {
  return certifications.find((certification) => certification.slug === slug);
}
