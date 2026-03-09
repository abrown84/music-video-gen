'use client'

import { useRef, useEffect, useMemo, useState } from 'react'

type VisualizationMode = 'bars' | 'waves' | 'particles' | 'sphere'

interface AdvancedAudioVisualizerProps {
  audioElement: HTMLAudioElement | null
  isPlaying: boolean
  width?: number
  height?: number
}

export default function AdvancedAudioVisualizer({ 
  audioElement, 
  isPlaying, 
  width = 500, 
  height = 400 
}: AdvancedAudioVisualizerProps) {
  // Responsive dimensions
  const [isMobile, setIsMobile] = useState(false)
  const [responsiveWidth, setResponsiveWidth] = useState(Math.min(width, 500))
  const [responsiveHeight, setResponsiveHeight] = useState(Math.min(height, 400))
  
  // Update responsive dimensions on mount and resize
  useEffect(() => {
    const updateDimensions = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      setResponsiveWidth(mobile ? Math.min(width, 350) : Math.min(width, 500))
      setResponsiveHeight(mobile ? Math.min(height, 250) : Math.min(height, 400))
    }
    
    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [width, height])
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<any>(null)
  const rendererRef = useRef<any>(null)
  const cameraRef = useRef<any>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  
  const [mode, setMode] = useState<VisualizationMode>('bars')
  const [intensity, setIntensity] = useState(1)
  const [isLoaded, setIsLoaded] = useState(false)
  const [audioContextState, setAudioContextState] = useState<string>('not-initialized')

  // Visualization objects
  const barsRef = useRef<any[]>([])
  const wavesRef = useRef<any[]>([])
  const particlesRef = useRef<any | null>(null)
  const sphereRef = useRef<any | null>(null)

  // Create Three.js scene
  const scene = useMemo(() => {
    return sceneRef.current
  }, [isLoaded])

  // Create camera
  const camera = useMemo(() => {
    return cameraRef.current
  }, [isLoaded])

  // Create renderer
  const renderer = useMemo(() => {
    return rendererRef.current
  }, [isLoaded]) // Add isLoaded as dependency to trigger re-evaluation

  // Initialize Three.js
  useEffect(() => {
    let THREE: any
    
    const initThree = async () => {
      try {
        console.log('Starting Three.js initialization...')
        THREE = await import('three')
        console.log('Three.js imported successfully')
        
        // Create scene
        const newScene = new THREE.Scene()
        newScene.background = new THREE.Color(0x0a0a0a)
        sceneRef.current = newScene
        console.log('Scene created')
        
        // Create camera
        const newCamera = new THREE.PerspectiveCamera(75, responsiveWidth / responsiveHeight, 0.1, 1000)
        newCamera.position.z = 15
        cameraRef.current = newCamera
        console.log('Camera created')
        
        // Create renderer
        const newRenderer = new THREE.WebGLRenderer({ 
          antialias: !isMobile, // Disable antialiasing on mobile for performance
          alpha: true,
          powerPreference: "high-performance"
        })
        newRenderer.setSize(responsiveWidth, responsiveHeight)
        newRenderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2)) // Lower pixel ratio on mobile
        rendererRef.current = newRenderer
        console.log('Renderer created with size:', responsiveWidth, 'x', responsiveHeight)
        
        setIsLoaded(true)
        console.log('Three.js initialization successful')
      } catch (error) {
        console.error('Failed to load Three.js:', error)
        setIsLoaded(false)
        // Fallback to 2D canvas if Three.js fails
        createFallbackVisualizer()
      }
    }
    
    if (mountRef.current) {
      console.log('Mount ref found, initializing Three.js...')
      initThree()
    } else {
      console.log('Mount ref not found yet')
    }
  }, [responsiveWidth, responsiveHeight])

  // Fallback 2D canvas visualizer
  const createFallbackVisualizer = () => {
    if (!mountRef.current) return
    
    console.log('Creating fallback 2D visualizer')
    const canvas = document.createElement('canvas')
    canvas.width = responsiveWidth
    canvas.height = responsiveHeight
    canvas.style.width = `${responsiveWidth}px`
    canvas.style.height = `${responsiveHeight}px`
    canvas.style.border = '1px solid #374151'
    canvas.style.borderRadius = '8px'
    
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, responsiveWidth, responsiveHeight)
      
      // Draw some placeholder bars
      const barCount = 32
      const barWidth = responsiveWidth / barCount - 2
      
      for (let i = 0; i < barCount; i++) {
        const x = i * (barWidth + 2)
        const height = Math.random() * responsiveHeight * 0.8
        const hue = (i / barCount) * 360
        
        ctx.fillStyle = `hsl(${hue}, 70%, 60%)`
        ctx.fillRect(x, responsiveHeight - height, barWidth, height)
      }
    }
    
    mountRef.current.appendChild(canvas)
    console.log('Fallback visualizer created')
  }

  // Create bars visualization
  const createBars = async () => {
    if (!scene || !isLoaded) return
    
    try {
      const THREE = await import('three')
      
      barsRef.current.forEach(bar => scene.remove(bar))
      barsRef.current = []

      const barCount = isMobile ? 32 : 64
      const barWidth = isMobile ? 0.4 : 0.3
      const barSpacing = isMobile ? 0.5 : 0.4
      const startX = -(barCount * (barWidth + barSpacing)) / 2

      for (let i = 0; i < barCount; i++) {
        const geometry = new THREE.BoxGeometry(barWidth, 1, barWidth)
        const material = new THREE.MeshPhongMaterial({
          color: new THREE.Color().setHSL(i / barCount, 0.8, 0.6),
          transparent: true,
          opacity: 0.8,
          shininess: 100
        })
        
        const bar = new THREE.Mesh(geometry, material)
        bar.position.x = startX + i * (barWidth + barSpacing)
        bar.position.y = 0
        
        scene.add(bar)
        barsRef.current.push(bar)
      }
      console.log(`Created ${barsRef.current.length} bars`)
    } catch (error) {
      console.error('Failed to create bars:', error)
    }
  }

  // Create waves visualization
  const createWaves = async () => {
    if (!scene || !isLoaded) return
    
    try {
      const THREE = await import('three')
      
      wavesRef.current.forEach(wave => scene.remove(wave))
      wavesRef.current = []

      const waveCount = isMobile ? 6 : 8
      const segments = isMobile ? 32 : 64

      for (let i = 0; i < waveCount; i++) {
        const geometry = new THREE.PlaneGeometry(20, 20, segments, segments)
        const material = new THREE.MeshPhongMaterial({
          color: new THREE.Color().setHSL(i / waveCount, 0.7, 0.5),
          transparent: true,
          opacity: 0.6,
          wireframe: true,
          side: THREE.DoubleSide
        })
        
        const wave = new THREE.Mesh(geometry, material)
        wave.position.z = i * 2 - (waveCount - 1)
        wave.rotation.x = -Math.PI / 2
        
        scene.add(wave)
        wavesRef.current.push(wave)
      }
    } catch (error) {
      console.error('Failed to create waves:', error)
    }
  }

  // Create particles visualization
  const createParticles = async () => {
    if (!scene || !isLoaded) return
    
    try {
      const THREE = await import('three')
      
      if (particlesRef.current) {
        scene.remove(particlesRef.current)
      }

      const particleCount = isMobile ? 500 : 1000
      const positions = new Float32Array(particleCount * 3)
      const colors = new Float32Array(particleCount * 3)

      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 20
        positions[i * 3 + 1] = (Math.random() - 0.5) * 20
        positions[i * 3 + 2] = (Math.random() - 0.5) * 20

        colors[i * 3] = Math.random()
        colors[i * 3 + 1] = Math.random()
        colors[i * 3 + 2] = Math.random()
      }

      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

      const material = new THREE.PointsMaterial({
        size: 0.1,
        vertexColors: true,
        transparent: true,
        opacity: 0.8
      })

      particlesRef.current = new THREE.Points(geometry, material)
      scene.add(particlesRef.current)
    } catch (error) {
      console.error('Failed to create particles:', error)
    }
  }

  // Create sphere visualization
  const createSphere = async () => {
    if (!scene || !isLoaded) return
    
    try {
      const THREE = await import('three')
      
      if (sphereRef.current) {
        scene.remove(sphereRef.current)
      }

      const geometry = new THREE.SphereGeometry(5, 32, 32)
      const material = new THREE.MeshPhongMaterial({
        color: 0x00ff88,
        transparent: true,
        opacity: 0.8,
        wireframe: true
      })

      sphereRef.current = new THREE.Mesh(geometry, material)
      scene.add(sphereRef.current)
    } catch (error) {
      console.error('Failed to create sphere:', error)
    }
  }

  // Setup audio context and analyzer
  const setupAudio = async () => {
    if (!audioElement || audioContextRef.current) return

    try {
      // Try different audio context constructors
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioContextClass) {
        console.error('AudioContext not supported in this browser')
        return
      }

      audioContextRef.current = new AudioContextClass()
      
      // Resume audio context if it's suspended (required by most browsers)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume()
        console.log('Audio context resumed')
      }
      
      analyserRef.current = audioContextRef.current.createAnalyser()
      analyserRef.current.fftSize = 256
      analyserRef.current.smoothingTimeConstant = 0.8
      
      // Check if source already exists to avoid "already connected" error
      if (!sourceRef.current) {
        sourceRef.current = audioContextRef.current.createMediaElementSource(audioElement)
        sourceRef.current.connect(analyserRef.current)
        analyserRef.current.connect(audioContextRef.current.destination)
      }
      
      setAudioContextState(audioContextRef.current.state)
      console.log('Audio context setup successful', {
        state: audioContextRef.current.state,
        sampleRate: audioContextRef.current.sampleRate
      })
    } catch (error) {
      console.error('Error setting up audio context:', error)
      // Fallback: still show visualizer with fake data
    }
  }

  // Animation loop
  const animate = () => {
    if (!isPlaying || !isLoaded) {
      animationFrameRef.current = requestAnimationFrame(animate)
      return
    }

    let dataArray: Uint8Array
    
    // Get frequency data if audio context is available
    if (analyserRef.current && audioContextRef.current?.state === 'running') {
      dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
      analyserRef.current.getByteFrequencyData(dataArray as any)
    } else {
      // Fallback: generate fake data for visual effect when audio context fails
      dataArray = new Uint8Array(128)
      for (let i = 0; i < dataArray.length; i++) {
        dataArray[i] = Math.random() * 128 + Math.sin(Date.now() * 0.001 + i * 0.1) * 64
      }
    }
    
    // Debug: log first few frequency values (only on desktop and when real data)
    if (!isMobile && analyserRef.current && dataArray.length > 0) {
      console.log('Frequency data:', dataArray.slice(0, 5))
    }

    switch (mode) {
      case 'bars':
        updateBars(dataArray)
        break
      case 'waves':
        updateWaves(dataArray)
        break
      case 'particles':
        updateParticles(dataArray)
        break
      case 'sphere':
        updateSphere(dataArray)
        break
    }

    // Rotate camera slowly (slower on mobile for better performance)
    if (camera) {
      const speed = isMobile ? 0.0001 : 0.0003
      camera.position.x = Math.sin(Date.now() * speed) * 15
      camera.position.z = Math.cos(Date.now() * speed) * 15
      camera.lookAt(0, 0, 0)
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
    animationFrameRef.current = requestAnimationFrame(animate)
  }

  const updateBars = (dataArray: Uint8Array) => {
    barsRef.current.forEach((bar, index) => {
      if (index < dataArray.length) {
        const frequency = dataArray[index] / 255
        const height = Math.max(0.1, frequency * 8 * intensity)
        
        bar.scale.y = height
        bar.position.y = height / 2
        
        bar.rotation.y += 0.01
        bar.rotation.z += 0.005
        
        const hue = (index / barsRef.current.length) + (Date.now() * 0.0001)
        const material = bar.material as any
        material.color.setHSL(hue % 1, 0.8, 0.6)
      }
    })
  }

  const updateWaves = (dataArray: Uint8Array) => {
    wavesRef.current.forEach((wave, waveIndex) => {
      const geometry = wave.geometry as any
      const position = geometry.attributes.position
      
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i)
        const y = position.getY(i)
        
        let z = 0
        for (let j = 0; j < Math.min(dataArray.length, 8); j++) {
          const frequency = dataArray[j] / 255
          z += Math.sin(x * 0.5 + Date.now() * 0.001) * frequency * intensity * 2
        }
        
        position.setZ(i, z)
      }
      
      position.needsUpdate = true
      
      wave.rotation.z += 0.005
      wave.material.opacity = 0.3 + (dataArray[waveIndex] || 0) / 255 * 0.4
    })
  }

  const updateParticles = (dataArray: Uint8Array) => {
    if (!particlesRef.current) return

    const positions = particlesRef.current.geometry.attributes.position.array as Float32Array
    const colors = particlesRef.current.geometry.attributes.color.array as Float32Array

    for (let i = 0; i < positions.length / 3; i++) {
      const index = Math.floor((i / (positions.length / 3)) * dataArray.length)
      const frequency = dataArray[index] || 0
      
      positions[i * 3 + 1] += (frequency / 255) * 0.1 * intensity
      
      if (positions[i * 3 + 1] > 10) {
        positions[i * 3 + 1] = -10
      }
      
      colors[i * 3] = (frequency / 255) * 0.8 + 0.2
      colors[i * 3 + 1] = 0.5
      colors[i * 3 + 2] = 1 - (frequency / 255) * 0.5
    }

    particlesRef.current.geometry.attributes.position.needsUpdate = true
    particlesRef.current.geometry.attributes.color.needsUpdate = true
    particlesRef.current.rotation.y += 0.01
  }

  const updateSphere = (dataArray: Uint8Array) => {
    if (!sphereRef.current) return

    const geometry = sphereRef.current.geometry as any
    const position = geometry.attributes.position
    
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const y = position.getY(i)
      const z = position.getZ(i)
      
      const index = Math.floor((i / position.count) * dataArray.length)
      const frequency = dataArray[index] || 0
      
      const radius = 5 + (frequency / 255) * 3 * intensity
      const length = Math.sqrt(x * x + y * y + z * z)
      
      if (length > 0) {
        position.setX(i, (x / length) * radius)
        position.setY(i, (y / length) * radius)
        position.setZ(i, (z / length) * radius)
      }
    }
    
    position.needsUpdate = true
    sphereRef.current.rotation.y += 0.01
    sphereRef.current.rotation.x += 0.005
  }

  // Add lighting
  useEffect(() => {
    if (!scene || !isLoaded) return

    const setupLighting = async () => {
      try {
        const THREE = await import('three')
        
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6)
        scene.add(ambientLight)

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
        directionalLight.position.set(10, 10, 5)
        scene.add(directionalLight)

        const pointLight = new THREE.PointLight(0x00ff88, 1, 100)
        pointLight.position.set(-10, 10, -10)
        scene.add(pointLight)

        return () => {
          scene.remove(ambientLight)
          scene.remove(directionalLight)
          scene.remove(pointLight)
        }
      } catch (error) {
        console.error('Failed to setup lighting:', error)
      }
    }
    
    setupLighting()
  }, [scene, isLoaded])

  // Setup audio when audio element changes
  useEffect(() => {
    if (audioElement && isLoaded) {
      setupAudio()
    }
  }, [audioElement, isLoaded])

  // Start/stop animation
  useEffect(() => {
    if (isPlaying && isLoaded) {
      // Resume audio context on play (required by browsers)
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().then(() => {
          console.log('Audio context resumed on play')
        })
      }
      animate()
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isPlaying, mode, isLoaded])

  // Mount renderer
  useEffect(() => {
    console.log('Mount renderer effect triggered:', {
      hasMountRef: !!mountRef.current,
      hasRenderer: !!renderer,
      isLoaded,
      mountRefElement: mountRef.current,
      rendererRef: !!rendererRef.current
    })
    
    if (mountRef.current && renderer && isLoaded) {
      console.log('Mounting renderer to DOM')
      mountRef.current.appendChild(renderer.domElement)
      console.log('Renderer mounted successfully')
    } else {
      console.log('Cannot mount renderer:', {
        hasMountRef: !!mountRef.current,
        hasRenderer: !!renderer,
        isLoaded,
        rendererType: renderer ? typeof renderer : 'null'
      })
    }

    return () => {
      if (mountRef.current && renderer) {
        console.log('Cleaning up renderer')
        mountRef.current.removeChild(renderer.domElement)
      }
    }
  }, [renderer, isLoaded])

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (renderer && camera && isLoaded) {
        const newIsMobile = window.innerWidth < 768
        const newResponsiveWidth = newIsMobile ? Math.min(width, 350) : Math.min(width, 500)
        const newResponsiveHeight = newIsMobile ? Math.min(height, 250) : Math.min(height, 400)
        
        camera.aspect = newResponsiveWidth / newResponsiveHeight
        camera.updateProjectionMatrix()
        renderer.setSize(newResponsiveWidth, newResponsiveHeight)
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [width, height, renderer, camera, isLoaded])

  // Create visualization based on mode
  useEffect(() => {
    if (!scene || !isLoaded) return

    // Clear existing visualizations
    barsRef.current.forEach(bar => scene.remove(bar))
    wavesRef.current.forEach(wave => scene.remove(wave))
    if (particlesRef.current) scene.remove(particlesRef.current)
    if (sphereRef.current) scene.remove(sphereRef.current)

    switch (mode) {
      case 'bars':
        createBars()
        break
      case 'waves':
        createWaves()
        break
      case 'particles':
        createParticles()
        break
      case 'sphere':
        createSphere()
        break
    }
  }, [mode, scene, isLoaded])

  // Cleanup
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
    }
  }, [])

  return (
    <div className="space-y-4">
      {/* Debug Info */}
      {!isMobile && (
        <div className="text-xs text-center text-gray-500 dark:text-gray-400 mb-2">
          3D: {isLoaded ? '✅' : '⏳'} | Audio Context: {audioContextState} | Mount Ref: {mountRef.current ? '✅' : '❌'}
        </div>
      )}
      
      {/* Test div to verify component is rendering */}
      <div className="text-center text-sm text-gray-600 dark:text-gray-400 mb-2">
        Visualizer Component Loaded - Width: {responsiveWidth}, Height: {responsiveHeight}
      </div>
      
      {/* Controls */}
      <div className={`flex ${isMobile ? 'flex-col gap-3' : 'flex-wrap gap-4'} justify-center`}>
        <div className={`flex items-center ${isMobile ? 'justify-between w-full' : 'space-x-2'}`}>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Mode:
          </label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as VisualizationMode)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 min-w-[120px]"
          >
            <option value="bars">Bars</option>
            <option value="waves">Waves</option>
            <option value="particles">Particles</option>
            <option value="sphere">Sphere</option>
          </select>
        </div>
        
        <div className={`flex items-center ${isMobile ? 'justify-between w-full' : 'space-x-2'}`}>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Intensity:
          </label>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.1"
            value={intensity}
            onChange={(e) => setIntensity(parseFloat(e.target.value))}
            className={`${isMobile ? 'w-32 h-3' : 'w-20 h-2'} bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer touch-manipulation`}
          />
        </div>
      </div>

      {/* Visualizer */}
      <div className="visualizer-container visualizer-debug">
        <div 
          ref={mountRef} 
          className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 mx-auto relative"
          style={{ width: responsiveWidth, height: responsiveHeight }}
        />
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg pointer-events-none"
               style={{ 
                 width: responsiveWidth, 
                 height: responsiveHeight,
                 top: 0,
                 left: '50%',
                 transform: 'translateX(-50%)'
               }}>
            <div className="text-white text-center">
              <div className="text-2xl mb-2">🎵</div>
              <div className="text-sm">Play audio to see visualization</div>
              {!isLoaded && (
                <div className="text-xs mt-2 text-gray-300">Loading 3D engine...</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
