"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { 
  RotateCcw, 
  Maximize2, 
  Minimize2, 
  Grid, 
  Layers, 
  Download, 
  Loader2, 
  Box, 
  AlertCircle,
  X,
  Lock,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

interface Interactive3DViewerProps {
  modelUrl: string;
  modelName?: string;
  fileFormat?: 'stl' | 'glb' | 'gltf';
  className?: string;
  defaultColor?: string;
  onDownload?: () => void;
  downloadLabel?: string;
  isDownloadLocked?: boolean;
  hideDownload?: boolean;
}

export default function Interactive3DViewer({
  modelUrl,
  modelName = 'model.stl',
  fileFormat,
  className = '',
  defaultColor = '#3b82f6',
  onDownload,
  downloadLabel,
  isDownloadLocked = false,
  hideDownload = false
}: Interactive3DViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isWireframe, setIsWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [dimensions, setDimensions] = useState<{ x: number; y: number; z: number } | null>(null);

  // References for Three.js instances to allow toggle interactions and robust resizing
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const meshGroupRef = useRef<THREE.Group | null>(null);
  const initialCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 5));
  const initialTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  // Precise canvas & camera dimension updater without layout shifts
  const handleResize = useCallback((width: number, height: number) => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera || width <= 0 || height <= 0) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    // Pass false as 3rd param to prevent Three.js from setting inline style.width/height on canvas
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    if (controlsRef.current) {
      controlsRef.current.update();
    }
  }, []);

  const updateDimensionsAndCamera = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (w > 0 && h > 0) {
      handleResize(w, h);
    }
  }, [handleResize]);

  // Sync fullscreen state with native browser events (e.g. clicking browser cross button or pressing ESC)
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreenEl = 
        document.fullscreenElement || 
        (document as any).webkitFullscreenElement || 
        (document as any).mozFullScreenElement || 
        (document as any).msFullscreenElement;

      const isCurrentlyFullscreen = Boolean(
        fullscreenEl && (fullscreenEl === containerRef.current || containerRef.current?.contains(fullscreenEl as Node))
      );
      setIsFullscreen(isCurrentlyFullscreen);

      const runResize = () => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        if (w > 0 && h > 0) {
          handleResize(w, h);
        }
      };

      // Trigger multi-tick resize updates across animation frames to match browser exit animations
      runResize();
      requestAnimationFrame(runResize);
      setTimeout(runResize, 50);
      setTimeout(runResize, 150);
      setTimeout(runResize, 300);
      setTimeout(runResize, 500);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, [handleResize]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !modelUrl) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setLoadProgress(0);

    const container = containerRef.current;
    const canvas = canvasRef.current;
    const width = Math.max(container.clientWidth || 0, 300);
    const height = Math.max(container.clientHeight || 0, 200);

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f3f4f6');
    sceneRef.current = scene;

    // 2. Camera setup with deep clipping range for CAD models
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50000);
    cameraRef.current = camera;

    // 3. Renderer setup
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;
    } catch (e: any) {
      setError(`WebGL initialization failed: ${e?.message || 'Unsupported graphics device'}`);
      setLoading(false);
      return;
    }

    // 4. OrbitControls with smooth zoom and generous zoom range
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 50000;
    controls.minDistance = 0.05;
    controls.zoomSpeed = 1.2;
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight1.position.set(5, 10, 7);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight2.position.set(-5, -5, -5);
    scene.add(dirLight2);

    // 6. Grid Helper
    const grid = new THREE.GridHelper(100, 50, 0x9ca3af, 0xd1d5db);
    grid.position.y = 0;
    scene.add(grid);
    gridHelperRef.current = grid;

    // Group for holding the model
    const meshGroup = new THREE.Group();
    scene.add(meshGroup);
    meshGroupRef.current = meshGroup;

    // Determine format
    const detectedFormat = fileFormat || (
      modelUrl.toLowerCase().endsWith('.glb') ? 'glb' :
      modelUrl.toLowerCase().endsWith('.gltf') ? 'gltf' : 'stl'
    );

    // Helper to center and frame any loaded 3D object
    const frameObject = (object: THREE.Object3D) => {
      const box = new THREE.Box3().setFromObject(object);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      setDimensions({
        x: Math.round(size.x * 10) / 10,
        y: Math.round(size.y * 10) / 10,
        z: Math.round(size.z * 10) / 10
      });

      // Reposition object so its bottom rests on y = 0
      object.position.x = -center.x;
      object.position.y = -box.min.y;
      object.position.z = -center.z;

      // Adjust grid size to match model
      const maxDim = Math.max(size.x, size.y, size.z, 10);
      grid.scale.set(maxDim / 20, 1, maxDim / 20);

      // Adjust camera distance
      const distance = maxDim * 2.2;
      camera.position.set(distance * 0.8, distance * 0.9, distance * 1.1);
      camera.lookAt(0, size.y / 2, 0);
      controls.target.set(0, size.y / 2, 0);

      // Deep camera clipping and dynamic zoom limits to enable extensive zoom out
      camera.far = Math.max(50000, maxDim * 100);
      camera.near = Math.min(0.1, maxDim * 0.001);
      camera.updateProjectionMatrix();

      controls.maxDistance = Math.max(30000, maxDim * 60);
      controls.minDistance = Math.max(0.05, maxDim * 0.01);
      controls.update();

      initialCamPosRef.current = camera.position.clone();
      initialTargetRef.current = controls.target.clone();
      controls.update();
    };

    // Load Model
    if (detectedFormat === 'stl') {
      const loader = new STLLoader();
      loader.load(
        modelUrl,
        (geometry) => {
          if (!isMounted) return;
          geometry.computeVertexNormals();

          const material = new THREE.MeshStandardMaterial({
            color: new THREE.Color(defaultColor),
            metalness: 0.2,
            roughness: 0.4,
            wireframe: false
          });

          const mesh = new THREE.Mesh(geometry, material);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          meshGroup.add(mesh);

          frameObject(meshGroup);
          setLoading(false);
        },
        (xhr) => {
          if (xhr.lengthComputable && isMounted) {
            setLoadProgress(Math.round((xhr.loaded / xhr.total) * 100));
          }
        },
        (err) => {
          if (!isMounted) return;
          console.error('Error loading STL:', err);
          setError('Failed to load 3D STL file. Please check file URL or format.');
          setLoading(false);
        }
      );
    } else {
      // GLB / GLTF
      const loader = new GLTFLoader();
      loader.load(
        modelUrl,
        (gltf) => {
          if (!isMounted) return;
          meshGroup.add(gltf.scene);
          frameObject(meshGroup);
          setLoading(false);
        },
        (xhr) => {
          if (xhr.lengthComputable && isMounted) {
            setLoadProgress(Math.round((xhr.loaded / xhr.total) * 100));
          }
        },
        (err) => {
          if (!isMounted) return;
          console.error('Error loading GLTF/GLB:', err);
          setError('Failed to load 3D GLTF/GLB model.');
          setLoading(false);
        }
      );
    }

    // Render loop with automatic resize reconciliation
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Auto-reconcile renderer & camera size to container dimensions every frame (fixes fullscreen exit alignment shift)
      const container = containerRef.current;
      if (container && renderer && camera) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 0 && h > 0) {
          const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
          const currentW = renderer.domElement.width;
          const currentH = renderer.domElement.height;
          const targetW = Math.floor(w * pixelRatio);
          const targetH = Math.floor(h * pixelRatio);
          if (currentW !== targetW || currentH !== targetH) {
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            if (controlsRef.current) {
              controlsRef.current.update();
            }
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize observer to watch container size accurately
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          handleResize(Math.floor(width), Math.floor(height));
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      isMounted = false;
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.dispose();
      meshGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
    };
  }, [modelUrl, fileFormat, defaultColor, handleResize]);

  // Toggle wireframe
  const toggleWireframe = () => {
    const nextState = !isWireframe;
    setIsWireframe(nextState);
    if (meshGroupRef.current) {
      meshGroupRef.current.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (m) m.wireframe = nextState;
        }
      });
    }
  };

  // Toggle grid
  const toggleGrid = () => {
    const nextState = !showGrid;
    setShowGrid(nextState);
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = nextState;
    }
  };

  // Reset Camera
  const resetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(initialCamPosRef.current);
      controlsRef.current.target.copy(initialTargetRef.current);
      controlsRef.current.update();
    }
  };

  // Zoom In / Zoom Out controls (smooth step zoom)
  const handleZoom = (delta: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    // delta > 0 zooms in (closer to target), delta < 0 zooms out (further away)
    const factor = delta > 0 ? 0.75 : 1.35;
    const offset = camera.position.clone().sub(controls.target);
    offset.multiplyScalar(factor);

    const newDist = offset.length();
    if (newDist >= controls.minDistance && newDist <= controls.maxDistance) {
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    const fullscreenEl = 
      document.fullscreenElement || 
      (document as any).webkitFullscreenElement || 
      (document as any).mozFullScreenElement || 
      (document as any).msFullscreenElement;

    if (!fullscreenEl) {
      const el = containerRef.current as any;
      const requestMethod = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      if (requestMethod) {
        requestMethod.call(el).then(() => {
          setIsFullscreen(true);
          setTimeout(updateDimensionsAndCamera, 50);
        }).catch(() => {
          setIsFullscreen(true);
        });
      } else {
        setIsFullscreen(true);
      }
    } else {
      const doc = document as any;
      const exitMethod = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
      if (exitMethod) {
        exitMethod.call(doc).then(() => {
          setIsFullscreen(false);
          setTimeout(updateDimensionsAndCamera, 50);
        }).catch(() => {
          setIsFullscreen(false);
        });
      } else {
        setIsFullscreen(false);
      }
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full rounded-2xl overflow-hidden bg-[#e5e7eb] border border-gray-300 shadow-sm flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen w-screen !m-0' : (className.includes('h-full') ? 'h-full min-h-[300px]' : 'h-[440px] sm:h-[500px]')
      } ${className}`}
      style={className.includes('h-full') ? { height: '100%', minHeight: '300px' } : undefined}
    >
      {/* Top Bar: Model Name & Dimensions */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg shadow-sm border border-gray-200 pointer-events-auto">
          <Box className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold text-gray-800 truncate max-w-[200px] sm:max-w-xs">
            {modelName}
          </span>
          {dimensions && (
            <span className="hidden sm:inline-block text-[10px] text-gray-500 font-mono pl-1 border-l border-gray-200">
              {dimensions.x} × {dimensions.y} × {dimensions.z} mm
            </span>
          )}
        </div>

        {/* Top Right Controls (Download + Exit Fullscreen if active) */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {!hideDownload && modelUrl && (
            isDownloadLocked ? (
              <button
                onClick={onDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all active:scale-95 cursor-pointer"
                title="Unlock and download 3D file"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{downloadLabel || 'Unlock Download'}</span>
              </button>
            ) : onDownload ? (
              <button
                onClick={onDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 hover:bg-white text-gray-700 hover:text-black rounded-lg text-xs font-medium border border-gray-200 shadow-sm transition-all active:scale-95 cursor-pointer"
                title="Download 3D File"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{downloadLabel || 'Download'}</span>
              </button>
            ) : (
              <a
                href={modelUrl}
                download={modelName}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 hover:bg-white text-gray-700 hover:text-black rounded-lg text-xs font-medium border border-gray-200 shadow-sm transition-all active:scale-95"
                title="Download 3D File"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
              </a>
            )
          )}

          {isFullscreen && (
            <button
              onClick={toggleFullscreen}
              className="p-1.5 bg-gray-900/80 hover:bg-gray-900 text-white rounded-lg text-xs border border-gray-700 shadow-sm transition-colors cursor-pointer flex items-center gap-1 px-2.5"
              title="Exit Fullscreen"
            >
              <X className="w-4 h-4" />
              <span>Exit</span>
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas */}
      <canvas 
        ref={canvasRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing block" 
        style={{ width: '100%', height: '100%', display: 'block' }}
      />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-gray-100/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-10">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <div className="text-center">
            <p className="text-xs font-semibold text-gray-700">Loading 3D Model...</p>
            {loadProgress > 0 && (
              <p className="text-[11px] font-mono text-gray-500">{loadProgress}%</p>
            )}
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 bg-red-50/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center gap-2 z-10">
          <AlertCircle className="w-8 h-8 text-red-500" />
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <p className="text-xs text-red-500">Ensure the file exists and is a valid .STL, .GLB, or .GLTF 3D model.</p>
        </div>
      )}

      {/* Bottom Floating Control Bar (Instructables / Fusion 360 Style) */}
      <div className="absolute bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-[#1f2937]/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-2xl border border-gray-700/60 pointer-events-auto">
        {/* Reset Camera */}
        <button
          onClick={resetCamera}
          className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          title="Reset Camera View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Zoom In */}
        <button
          onClick={() => handleZoom(1)}
          className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          title="Zoom In (+)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* Zoom Out */}
        <button
          onClick={() => handleZoom(-1)}
          className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          title="Zoom Out (-)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {/* Wireframe Toggle */}
        <button
          onClick={toggleWireframe}
          className={`p-2 rounded-full transition-colors cursor-pointer ${
            isWireframe ? 'text-blue-400 bg-white/15' : 'text-gray-300 hover:text-white hover:bg-white/10'
          }`}
          title="Toggle Wireframe"
        >
          <Layers className="w-4 h-4" />
        </button>

        {/* Grid Toggle */}
        <button
          onClick={toggleGrid}
          className={`p-2 rounded-full transition-colors cursor-pointer ${
            showGrid ? 'text-blue-400 bg-white/15' : 'text-gray-300 hover:text-white hover:bg-white/10'
          }`}
          title="Toggle Floor Grid"
        >
          <Grid className="w-4 h-4" />
        </button>

        {/* Fullscreen Toggle */}
        <button
          onClick={toggleFullscreen}
          className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
