import { MockConnector } from './mockConnector.js';
import { LinkedInConnector } from './linkedinConnector.js';
import { DevtoConnector } from './devtoConnector.js';

const connectors = {
  x: new MockConnector('x'),
  instagram: new MockConnector('instagram'),
  facebook: new MockConnector('facebook'),
  ghost: new MockConnector('ghost'),
  linkedin: new LinkedInConnector(),
  devto: new DevtoConnector(),
};

export function getConnector(platform) {
  const connector = connectors[platform];
  if (!connector) {
    throw new Error(`Unsupported platform: ${platform}`);
  }
  return connector;
}
