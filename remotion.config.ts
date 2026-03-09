import { Config } from '@remotion/cli/config'

Config.setVideoImageFormat('jpeg')
Config.setOverwriteOutput(true)

// Set output directory for rendered videos
Config.setOutputLocation('./public/rendered')
