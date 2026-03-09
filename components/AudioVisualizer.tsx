'use client'

import { useRef, useEffect, useMemo, useState } from 'react'

interface AudioVisualizerProps {
  audioElement: HTMLAudioElement | null
  isPlaying: boolean
  width?: number
  height?: number
}

export default function AudioVisualizer({ 
  audioElement, 
  isPlaying, 
  width = 400, 
  height = 300 
}: AudioVisualizerProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<any>(null)
  const rendererRef = useRef<any>(null)
  const cameraRef = useRef<any>(null)
  const barsRef = useRef<any[]>([])
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  // Create Three.js scene
  const scene = useMemo(() => {
    if (sceneRef.current) return sceneRef.current
    return null
  }, [])

  // Create camera
  const camera = useMemo(() => {
    if (cameraRef.current) return cameraRef.current
    return null
  }, [])

  // Create renderer
  const renderer = useMemo(() => {
    if (rendererRef.current) return rendererRef.current
    return null
  }, [])

  // Initialize Three.js
  useEffect(() => {
    let THREE: any
    
    const initThree = async () => {
      try {
        THREE = await import('three')
        
        // Create scene
        const newScene = new THREE.Scene()
        newScene.background = new THREE.Color(0x0a0a0a)
        sceneRef.current = newScene
        
        // Create camera
        const newCamera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000)
        newCamera.position.z = 15
        cameraRef.current = newCamera
        
        // Create renderer
        const newRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        newRenderer.setSize(width, height)
        newRenderer.setPixelRatio(window.devicePixelRatio)
        rendererRef.current = newRenderer
        
        // Create bars after initialization
        createBarsWithThree(THREE)
        
        setIsLoaded(true)
      } catch (error) {
        console.error('Failed to load Three.js:', error)
      }
    }
    
    initThree()
  }, [width, height])

  // Create audio bars with THREE instance
  const createBarsWithThree = (THREE: any) => {
    if (!scene) return
    
    // Clear existing bars
    barsRef.current.forEach(bar => scene.remove(bar))
    barsRef.current = []

    const barCount = 64
    const barWidth = 0.3
    const barSpacing = 0.4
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
  }



  // Setup audio context and analyzer
  const setupAudio = () => {
    if (!audioElement || audioContextRef.current) return

    try {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
      analyserRef.current = audioContextRef.current.createAnalyser()
      analyserRef.current.fftSize = 128
      analyserRef.current.smoothingTimeConstant = 0.8
      
      sourceRef.current = audioContextRef.current.createMediaElementSource(audioElement)
      sourceRef.current.connect(analyserRef.current)
      analyserRef.current.connect(audioContextRef.current.destination)
    } catch (error) {
      console.error('Error setting up audio context:', error)
    }
  }

  // Animation loop
  const animate = () => {
    if (!isPlaying || !analyserRef.current || !isLoaded) {
      animationFrameRef.current = requestAnimationFrame(animate)
      return
    }

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(dataArray as any)

    // Update bar heights based on frequency data
    barsRef.current.forEach((bar, index) => {
      if (index < dataArray.length) {
        const frequency = dataArray[index] / 255
        const height = Math.max(0.1, frequency * 8)
        
        bar.scale.y = height
        bar.position.y = height / 2
        
        // Add some rotation for visual interest
        bar.rotation.y += 0.01
        bar.rotation.z += 0.005
        
        // Update color based on frequency
        const hue = (index / barsRef.current.length) + (Date.now() * 0.0001)
        const material = bar.material as any
        material.color.setHSL(hue % 1, 0.8, 0.6)
      }
    })

    // Rotate camera slowly
    if (camera) {
      camera.position.x = Math.sin(Date.now() * 0.0005) * 15
      camera.position.z = Math.cos(Date.now() * 0.0005) * 15
      camera.lookAt(0, 0, 0)
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
    animationFrameRef.current = requestAnimationFrame(animate)
  }

  // Add lighting
  useEffect(() => {
    if (!scene || !isLoaded) return

    const setupLighting = async () => {
      try {
        const THREE = await import('three')
        
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6)
        scene.add(ambientLight)

        // Directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
        directionalLight.position.set(10, 10, 5)
        scene.add(directionalLight)

        // Point light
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
    if (audioElement) {
      setupAudio()
    }
  }, [audioElement])

  // Start/stop animation
  useEffect(() => {
    if (isPlaying) {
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
  }, [isPlaying])

  // Mount renderer
  useEffect(() => {
    if (mountRef.current && renderer) {
      mountRef.current.appendChild(renderer.domElement)
    }

    return () => {
      if (mountRef.current && renderer) {
        mountRef.current.removeChild(renderer.domElement)
      }
    }
  }, [renderer])

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (renderer && camera) {
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setSize(width, height)
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [width, height, renderer, camera])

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
    <div className="relative">
      <div 
        ref={mountRef} 
        className="rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
        style={{ width, height }}
      />
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-lg">
          <div className="text-white text-center">
            <div className="text-2xl mb-2">🎵</div>
            <div className="text-sm">Play audio to see visualization</div>
          </div>
        </div>
      )}
    </div>
  )
}
