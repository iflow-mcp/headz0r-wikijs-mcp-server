#!/usr/bin/env node

/**
 * MCP Server for Wiki.js - Standard MCP Protocol Implementation
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { config as dotenvConfig } from 'dotenv';
import { WikiJsApi } from '../dist/api.js';

// Load environment variables
dotenvConfig();

// Configuration
const WIKIJS_BASE_URL = process.env.WIKIJS_BASE_URL || 'http://localhost:3000';
const WIKIJS_TOKEN = process.env.WIKIJS_TOKEN || '';

console.error('Wiki.js MCP Server starting...');
console.error(`Base URL: ${WIKIJS_BASE_URL}`);
console.error(`Token: ${WIKIJS_TOKEN ? 'provided' : 'not provided'}`);

// Create Wiki.js API instance
const wikiJsApi = new WikiJsApi(WIKIJS_BASE_URL, WIKIJS_TOKEN);

// Define available tools
const tools = [
  {
    name: 'get_page',
    description: 'Get page information by ID',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID in Wiki.js'
        }
      },
      required: ['id']
    }
  },
  {
    name: 'get_page_content',
    description: 'Get page content by ID',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID in Wiki.js'
        }
      },
      required: ['id']
    }
  },
  {
    name: 'list_pages',
    description: 'List pages with sorting options',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of pages to return (default 50)'
        },
        orderBy: {
          type: 'string',
          description: 'Sort field (TITLE, CREATED, UPDATED)'
        }
      }
    }
  },
  {
    name: 'search_pages',
    description: 'Search pages by query',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query'
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results (default 10)'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'create_page',
    description: 'Create a new page in Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Page title'
        },
        content: {
          type: 'string',
          description: 'Page content (Markdown format)'
        },
        path: {
          type: 'string',
          description: 'Page path (e.g., "folder/page")'
        },
        description: {
          type: 'string',
          description: 'Page description'
        }
      },
      required: ['title', 'content', 'path']
    }
  },
  {
    name: 'update_page',
    description: 'Update existing page in Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID to update'
        },
        content: {
          type: 'string',
          description: 'New page content (Markdown format)'
        }
      },
      required: ['id', 'content']
    }
  },
  {
    name: 'delete_page',
    description: 'Delete page from Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID to delete'
        }
      },
      required: ['id']
    }
  },
  {
    name: 'list_users',
    description: 'List all users in Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'search_users',
    description: 'Search users by query',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (name or email)'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'list_groups',
    description: 'List user groups in Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'create_user',
    description: 'Create new user in Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {
        email: {
          type: 'string',
          description: 'User email'
        },
        name: {
          type: 'string',
          description: 'User name'
        },
        passwordRaw: {
          type: 'string',
          description: 'User password (plain text)'
        },
        providerKey: {
          type: 'string',
          description: 'Auth provider key (default "local")'
        },
        groups: {
          type: 'array',
          items: {
            type: 'number'
          },
          description: 'Array of group IDs (default [2])'
        },
        mustChangePassword: {
          type: 'boolean',
          description: 'Require password change on next login (default false)'
        },
        sendWelcomeEmail: {
          type: 'boolean',
          description: 'Send welcome email (default false)'
        }
      },
      required: ['email', 'name', 'passwordRaw']
    }
  },
  {
    name: 'update_user',
    description: 'Update user information in Wiki.js',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'User ID to update'
        },
        name: {
          type: 'string',
          description: 'New user name'
        }
      },
      required: ['id', 'name']
    }
  },
  {
    name: 'list_all_pages',
    description: 'List all pages including unpublished',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of pages (default 50)'
        },
        orderBy: {
          type: 'string',
          description: 'Sort field (TITLE, CREATED, UPDATED)'
        },
        includeUnpublished: {
          type: 'boolean',
          description: 'Include unpublished pages (default true)'
        }
      }
    }
  },
  {
    name: 'search_unpublished_pages',
    description: 'Search unpublished pages',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query'
        },
        limit: {
          type: 'number',
          description: 'Maximum results (default 10)'
        }
      },
      required: ['query']
    }
  },
  {
    name: 'force_delete_page',
    description: 'Force delete page (including unpublished)',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID to delete'
        }
      },
      required: ['id']
    }
  },
  {
    name: 'get_page_status',
    description: 'Get page publication status',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID'
        }
      },
      required: ['id']
    }
  },
  {
    name: 'publish_page',
    description: 'Publish unpublished page',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          description: 'Page ID to publish'
        }
      },
      required: ['id']
    }
  }
];

// Create MCP server
const server = new Server(
  {
    name: 'wikijs-mcp-server',
    version: '1.3.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool list requests
server.setRequestHandler(ListToolsRequestSchema, async () => {
  console.error('Received tools/list request');
  return {
    tools: tools
  };
});

// Handle tool call requests
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  console.error(`Received tool call: ${name}`, args);

  try {
    let result;

    switch (name) {
      case 'get_page':
        result = await wikiJsApi.getPageById(args.id);
        break;
      case 'get_page_content':
        result = await wikiJsApi.getPageContent(args.id);
        break;
      case 'list_pages':
        result = await wikiJsApi.getPagesList(args.limit, args.orderBy);
        break;
      case 'search_pages':
        result = await wikiJsApi.searchPages(args.query, args.limit);
        break;
      case 'create_page':
        result = await wikiJsApi.createPage(args.title, args.content, args.path, args.description);
        break;
      case 'update_page':
        result = await wikiJsApi.updatePage(args.id, args.content);
        break;
      case 'delete_page':
        result = await wikiJsApi.deletePage(args.id);
        break;
      case 'list_users':
        result = await wikiJsApi.getUsersList();
        break;
      case 'search_users':
        result = await wikiJsApi.searchUsers(args.query);
        break;
      case 'list_groups':
        result = await wikiJsApi.getGroupsList();
        break;
      case 'create_user':
        result = await wikiJsApi.createUser(args.email, args.name, args.passwordRaw, args.providerKey, args.groups, args.mustChangePassword, args.sendWelcomeEmail);
        break;
      case 'update_user':
        result = await wikiJsApi.updateUser(args.id, args.name);
        break;
      case 'list_all_pages':
        result = await wikiJsApi.getAllPagesList(args.limit, args.orderBy, args.includeUnpublished);
        break;
      case 'search_unpublished_pages':
        result = await wikiJsApi.searchUnpublishedPages(args.query, args.limit);
        break;
      case 'force_delete_page':
        result = await wikiJsApi.forceDeletePage(args.id);
        break;
      case 'get_page_status':
        result = await wikiJsApi.getPageStatus(args.id);
        break;
      case 'publish_page':
        result = await wikiJsApi.publishPage(args.id);
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  } catch (error) {
    console.error(`Error executing tool ${name}:`, error);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ error: error.message }, null, 2)
        }
      ],
      isError: true
    };
  }
});

// Start server
async function main() {
  console.error('Starting MCP server...');
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error('Wiki.js MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});