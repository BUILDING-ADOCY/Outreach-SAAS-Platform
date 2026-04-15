export type ServiceBoundary = {
  name: string;
  owns: string[];
  publishes: string[];
  consumes: string[];
  dependsOn: string[];
  extractionReadiness: 'now' | 'later';
  notes: string[];
};
