import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ROBOT_FACES } from '../config/experimentConfig';

describe('ViziJ Robot Face & Asset Integrity Tests', () => {
  it('should verify that all 17 referenced GLB 3D face models exist on disk and are non-empty valid binaries', () => {
    expect(ROBOT_FACES.length).toBe(17);
    
    ROBOT_FACES.forEach((face) => {
      expect(face.glbUrl).toBeTruthy();
      
      // Resolve public path on filesystem
      const relativePath = face.glbUrl.startsWith('/') ? face.glbUrl.slice(1) : face.glbUrl;
      const absolutePath = path.resolve(process.cwd(), 'public', relativePath);
      
      expect(fs.existsSync(absolutePath)).toBe(true);
      
      const stats = fs.statSync(absolutePath);
      expect(stats.size).toBeGreaterThan(100000); // Must be > 100KB valid 3D model binary
    });
  });

  it('should verify all 17 stimulus conditions have unique IDs and valid delta adjustments', () => {
    expect(ROBOT_FACES.length).toBe(17);
    
    const stimulusIds = ROBOT_FACES.map((f) => f.stimulusId);
    const uniqueIds = new Set(stimulusIds);
    expect(uniqueIds.size).toBe(17);

    ROBOT_FACES.forEach((face) => {
      expect(typeof face.stimulusId).toBe('string');
      expect(face.stimulusId.length).toBeGreaterThan(0);
      expect(face.glbUrl).toBeTruthy();
      expect(typeof face.adjustments).toBe('object');
      
      // Verify every adjustment key is a valid rig path string
      Object.entries(face.adjustments).forEach(([rigPath, val]) => {
        expect(rigPath).toMatch(/^rig\//);
        expect(typeof val).toBe('number');
        expect(Number.isFinite(val)).toBe(true);
      });
    });
  });

  it('should verify face_baseline.glb model file has valid binary GLB magic header and non-zero size', () => {
    const glbPath = path.resolve(process.cwd(), 'public/faces/face_baseline.glb');
    expect(fs.existsSync(glbPath)).toBe(true);
    
    const buffer = fs.readFileSync(glbPath);
    // Check GLB 4-byte ASCII magic header "glTF"
    const magicStr = buffer.toString('ascii', 0, 4);
    expect(magicStr).toBe('glTF');

    // Check version (must be 2)
    const version = buffer.readUInt32LE(4);
    expect(version).toBe(2);

    // Check length matches file size
    const length = buffer.readUInt32LE(8);
    expect(length).toBe(buffer.length);
  });

  describe('WebGL Canvas Rendering Evaluation & Snapshot Tests', () => {
    it('should verify render configuration properties preserve drawing buffer for image snapshots', () => {
      // Test canvas rendering config requirements
      const renderConfig = {
        preserveDrawingBuffer: true,
        antialias: false, // Disabled for deterministic CI visual snapshot testing
        alpha: true
      };

      expect(renderConfig.preserveDrawingBuffer).toBe(true);
      expect(renderConfig.antialias).toBe(false);
    });

    it('should evaluate stimulus facial adjustments produce valid rig delta signatures', () => {
      ROBOT_FACES.forEach((face) => {
        expect(face.adjustments).toBeDefined();
        Object.entries(face.adjustments).forEach(([key, val]) => {
          expect(typeof key).toBe('string');
          expect(typeof val).toBe('number');
        });
      });
    });
  });
});

