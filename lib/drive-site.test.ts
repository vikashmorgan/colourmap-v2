import { describe, expect, it } from 'vitest';

import {
  ARENA_PAGE,
  DRIVE_PAGE,
  driveHosts,
  drivePath,
  isDriveHost,
  SKY_MAPS_PAGE,
  siteFor,
  sitePath,
} from './drive-site';

describe('the standalone drive site', () => {
  it('knows its own hosts, with or without a port, and extra ones from the environment', () => {
    expect(isDriveHost('colour-drive.vercel.app')).toBe(true);
    expect(isDriveHost('Colour-Drive.vercel.app:443')).toBe(true);
    expect(isDriveHost('colourbrain.vercel.app')).toBe(false);
    expect(isDriveHost(null)).toBe(false);
    const hosts = driveHosts(' drive.example.com , ');
    expect(isDriveHost('drive.example.com', hosts)).toBe(true);
  });

  it('sends every page to the game and lets files and the framework through', () => {
    expect(drivePath('/')).toBe(DRIVE_PAGE);
    expect(drivePath('/login')).toBe(DRIVE_PAGE);
    expect(drivePath('/api/coding/notes')).toBe(DRIVE_PAGE);
    expect(drivePath(DRIVE_PAGE)).toBeNull();
    expect(drivePath('/_next/static/chunks/a.js')).toBeNull();
    expect(drivePath('/icon.png')).toBeNull();
    expect(drivePath('/manifest.webmanifest')).toBeNull();
  });

  it('knows which game each site is', () => {
    expect(siteFor('colour-drive.vercel.app')).toBe(DRIVE_PAGE);
    expect(siteFor('DeltaClash.vercel.app:443')).toBe(ARENA_PAGE);
    expect(siteFor('colourbrain.vercel.app')).toBeNull();
    expect(siteFor(undefined)).toBeNull();
    expect(siteFor('clash.example.com', driveHosts(''), ['clash.example.com'])).toBe(ARENA_PAGE);
  });

  it('sends every page on Delta Clash to the arena', () => {
    expect(sitePath('/', ARENA_PAGE)).toBe(ARENA_PAGE);
    expect(sitePath('/geometry-field/garage', ARENA_PAGE)).toBe(ARENA_PAGE);
    expect(sitePath(ARENA_PAGE, ARENA_PAGE)).toBeNull();
    expect(sitePath('/og.png', ARENA_PAGE)).toBeNull();
  });

  it('knows the Sky Maps website, and extra hosts for it', () => {
    expect(siteFor('skymaps.vercel.app')).toBe(SKY_MAPS_PAGE);
    expect(siteFor('SkyMaps.vercel.app:443')).toBe(SKY_MAPS_PAGE);
    expect(siteFor('maps.example.com', driveHosts(''), [], ['maps.example.com'])).toBe(
      SKY_MAPS_PAGE,
    );
    expect(sitePath('/', SKY_MAPS_PAGE)).toBe(SKY_MAPS_PAGE);
    expect(sitePath('/sky-maps/map.webp', SKY_MAPS_PAGE)).toBeNull();
  });
});
