#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class LlamaServer {
  constructor() {
    this.modelPath = path.join(__dirname, 'models', 'llama-3-7B-Q4_K_M.gguf');
    this.llamaCliPath = path.join(__dirname, 'llama.cpp', 'build', 'bin', 'llama-cli');
    this.isModelLoaded = false;
    this.currentProcess = null;
  }

  async startServer(port = 3001) {
    const app = express();
    
    app.use(express.json());
    
    // Health check endpoint
    app.get('/health', (req, res) => {
      res.json({ 
        status: 'ok', 
        modelLoaded: this.isModelLoaded,
        modelPath: this.modelPath 
      });
    });

    // Classification endpoint
    app.post('/classify', async (req, res) => {
      try {
        const { content } = req.body;
        
        if (!content) {
          return res.status(400).json({ error: 'Content is required' });
        }

        const classification = await this.classifyContent(content);
        res.json(classification);
      } catch (error) {
        console.error('Classification error:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Start server
    app.listen(port, () => {
      console.log(`Llama server running on port ${port}`);
      console.log(`Model path: ${this.modelPath}`);
    });
  }

  async classifyContent(content) {
    const prompt = this.buildClassificationPrompt(content);
    
    return new Promise((resolve, reject) => {
      const args = [
        '-m', this.modelPath,
        '-p', prompt,
        '-n', '100',
        '--temp', '0.3',
        '--top-p', '0.9',
        '--repeat-penalty', '1.1',
        '--no-display-prompt',
        '--ctx-size', '1024'
      ];

      console.log('Running llama-cli with args:', args);
      
      const process = spawn(this.llamaCliPath, args, {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let errorOutput = '';
      let isResolved = false;

      // Set timeout for 30 seconds
      const timeout = setTimeout(() => {
        if (!isResolved) {
          process.kill('SIGTERM');
          isResolved = true;
          reject(new Error('Classification timeout after 30 seconds'));
        }
      }, 30000);

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        clearTimeout(timeout);
        
        if (isResolved) return;
        isResolved = true;

        if (code !== 0) {
          console.error('llama-cli error:', errorOutput);
          reject(new Error(`llama-cli exited with code ${code}: ${errorOutput}`));
          return;
        }

        try {
          const classification = this.parseOutput(output, content);
          resolve(classification);
        } catch (error) {
          reject(error);
        }
      });

      process.on('error', (error) => {
        clearTimeout(timeout);
        if (!isResolved) {
          isResolved = true;
          reject(error);
        }
      });
    });
  }

  buildClassificationPrompt(content) {
    return `<|im_start|>system
You are a GTD (Getting Things Done) assistant. You must respond with ONLY valid JSON, no other text.

<|im_end|>
<|im_start|>user
Classify this GTD item: "${content}"

Respond with JSON only:
{
  "isActionable": boolean,
  "confidence": number,
  "suggestedCategory": "next-actions|waiting-for|someday-maybe|reference",
  "suggestedNextAction": "string or null",
  "reasoning": "string"
}
<|im_end|>
<|im_start|>assistant
{`;
  }

  parseOutput(output, originalContent) {
    console.log('Raw llama-cli output:', output);
    
    // Clean the output - remove debug info and extract just the response
    let cleanOutput = output;
    
    // Remove common debug prefixes
    const debugPatterns = [
      /^.*?sampler seed:.*?\n/m,
      /^.*?generate:.*?\n/m,
      /^.*?llama_perf.*?\n/m,
      /^.*?ggml_metal.*?\n/m,
      /^.*?load:.*?\n/m,
      /^.*?print_info:.*?\n/m,
      /^.*?llama_context:.*?\n/m,
      /^.*?system_info:.*?\n/m,
      /^.*?common_init.*?\n/m,
      /^.*?main:.*?\n/m,
      /^.*?build:.*?\n/m,
      /^.*?llama_model.*?\n/m,
      /^.*?load_tensors:.*?\n/m,
      /^.*?ggml_metal_init:.*?\n/m,
      /^.*?llama_kv_cache:.*?\n/m,
      /^.*?llama_memory.*?\n/m,
      /^.*?ggml_metal_free:.*?\n/m
    ];
    
    for (const pattern of debugPatterns) {
      cleanOutput = cleanOutput.replace(pattern, '');
    }
    
    // Extract content after the prompt
    const promptEnd = cleanOutput.indexOf('assistant\n{');
    if (promptEnd !== -1) {
      cleanOutput = cleanOutput.substring(promptEnd + 11); // Skip "assistant\n{"
    }
    
    // Try multiple JSON extraction patterns
    let jsonMatch = null;
    
    // Pattern 1: Look for complete JSON object
    jsonMatch = cleanOutput.match(/\{[\s\S]*?\}/);
    
    // Pattern 2: Look for JSON in the last few lines
    if (!jsonMatch) {
      const lines = cleanOutput.split('\n').slice(-5);
      const text = lines.join(' ').trim();
      jsonMatch = text.match(/\{[\s\S]*?\}/);
    }
    
    // Pattern 3: Look for any JSON-like structure
    if (!jsonMatch) {
      jsonMatch = cleanOutput.match(/\{[\s\S]*\}/);
    }

    if (!jsonMatch) {
      console.warn('No JSON found in output, using fallback classification');
      console.warn('Cleaned output was:', cleanOutput);
      return this.createFallbackClassification(originalContent);
    }

    try {
      let jsonStr = jsonMatch[0];
      
      // Ensure the JSON is complete
      if (!jsonStr.endsWith('}')) {
        jsonStr += '}';
      }
      
      console.log('Extracted JSON string:', jsonStr);
      
      const parsed = JSON.parse(jsonStr);
      
      // Validate and clean the response
      return {
        isActionable: Boolean(parsed.isActionable),
        confidence: Math.max(0, Math.min(1, parseFloat(parsed.confidence) || 0.5)),
        suggestedCategory: parsed.suggestedCategory || 'reference',
        suggestedNextAction: parsed.suggestedNextAction || undefined,
        reasoning: parsed.reasoning || 'AI classification completed'
      };
    } catch (error) {
      console.warn('Failed to parse JSON:', error.message);
      console.warn('JSON string was:', jsonMatch[0]);
      return this.createFallbackClassification(originalContent);
    }
  }

  createFallbackClassification(content) {
    const isActionable = /call|schedule|meet|buy|send|email|write|create|build|fix|update|complete|finish|start|begin/i.test(content);
    
    return {
      isActionable,
      confidence: isActionable ? 0.7 : 0.3,
      suggestedCategory: isActionable ? 'next-actions' : 'reference',
      suggestedNextAction: isActionable ? `Process: ${content}` : undefined,
      reasoning: 'Fallback classification based on keyword analysis'
    };
  }
}

// Start server if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = new LlamaServer();
  server.startServer().catch(console.error);
}

export default LlamaServer;
