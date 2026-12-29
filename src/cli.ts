#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-explicit-any */

import { Command, CommandError } from '@dephub/command';
import { logger } from '@dephub/logger';

import { get, http, post } from './index.ts';

const cmd = new Command()
  .name(__PKG_NAME__.split('/')[1])
  .description(__PKG_DESCRIPTION__)
  .version(__PKG_VERSION__);

// GET command
cmd
  .command('get', 'Perform HTTP GET request')
  .argument('url', 'URL to request')
  .option('headers', {
    description: 'Request headers as JSON string',
    optional: true,
  })
  .option('timeout', {
    description: 'Request timeout in milliseconds',
    optional: true,
  })
  .option('output', {
    description: 'Output file to save response',
    optional: true,
  })
  .handler(async ({ args: { url }, options }) => {
    try {
      const config: any = {};
      if (options.headers) {
        try {
          config.headers = JSON.parse(options.headers);
        } catch {
          logger.error('Invalid headers JSON format');
          process.exit(1);
        }
      }
      if (options.timeout) {
        config.timeout = parseInt(options.timeout);
      }

      const response = await get(url, config);
      const data = await response.text();

      if (options.output) {
        const { writeFile } = await import('@dephub/write');
        await writeFile(options.output, data);
        logger.success(`Response saved to ${options.output}`);
      } else {
        process.stdout.write(data);
      }
    } catch (err) {
      if (err instanceof Error) {
        logger.error(`Request failed: ${err.message}`);
      }
      throw err;
    }
  });

// POST command
cmd
  .command('post', 'Perform HTTP POST request')
  .argument('url', 'URL to request')
  .option('headers', {
    description: 'Request headers as JSON string',
    optional: true,
  })
  .option('body', { description: 'Request body data' })
  .option('timeout', {
    description: 'Request timeout in milliseconds',
    optional: true,
  })
  .handler(async ({ args: { url }, options }) => {
    try {
      const config: any = {
        headers: { 'Content-Type': 'application/json' },
      };

      if (options.headers) {
        try {
          config.headers = {
            ...config.headers,
            ...JSON.parse(options.headers),
          };
        } catch {
          logger.error('Invalid headers JSON format');
          process.exit(1);
        }
      }

      if (options.body) {
        config.body = options.body;
      }

      if (options.timeout) {
        config.timeout = parseInt(options.timeout);
      }

      const response = await post(url, config);
      const data = await response.text();
      process.stdout.write(data);
    } catch (err) {
      if (err instanceof Error) {
        logger.error(`Request failed: ${err.message}`);
      }
      throw err;
    }
  });

// Generic HTTP command (any method)
cmd
  .command('request', 'Perform HTTP request with custom method')
  .argument('method', 'HTTP method (GET, POST, PUT, DELETE, PATCH)')
  .argument('url', 'URL to request')
  .option('headers', {
    description: 'Request headers as JSON string',
    optional: true,
  })
  .option('body', { description: 'Request body data', optional: true })
  .option('timeout', {
    description: 'Request timeout in milliseconds',
    optional: true,
  })
  .handler(async ({ args: { method, url }, options }) => {
    try {
      const config: any = { method: method.toUpperCase() };

      if (options.headers) {
        try {
          config.headers = JSON.parse(options.headers);
        } catch {
          logger.error('Invalid headers JSON format');
          process.exit(1);
        }
      }

      if (options.body) {
        config.body = options.body;
        config.headers ??= {};
        config.headers['Content-Type'] = 'application/json';
      }

      if (options.timeout) {
        config.timeout = parseInt(options.timeout);
      }

      const response = await http(url, config);
      const data = await response.text();
      process.stdout.write(data);
    } catch (err) {
      if (err instanceof CommandError) {
        logger.error(`Request failed: ${err.message}`);
      }

      throw err;
    }
  });

try {
  await cmd.run();
} catch (err) {
  if (err instanceof CommandError) {
    logger.error(`\nError: ${err.message}\n`);
    cmd.help();
    process.exit(1);
  }
  throw err;
}
