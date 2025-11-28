import swaggerJsdoc from 'swagger-jsdoc';
import { SwaggerDefinition } from 'swagger-jsdoc';
import config from './index';

// Basic Swagger definition
const swaggerDefinition: SwaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'ACKO HMS Video Calling Backend API',
    version: '1.0.0',
    description: `
      Comprehensive backend API for HMS (100ms) video calling platform integration.
      
      This API provides:
      - HMS room management (create, update)
      - Auth token generation for client SDKs
      - Webhook handling for recording and transcription events
      - AI-powered call summarization
      - Firebase integration for data persistence
      - Google Cloud Storage for media files
      
      **Authentication:** All endpoints (except webhooks) require Bearer token authentication.
      **Authorization:** Some endpoints require specific user roles (agent).
    `,
    contact: {
      name: 'ACKO Development Team',
      email: 'dev@acko.com'
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.port}`,
      description: 'Development server'
    },
    {
      url: 'https://api.acko.com',
      description: 'Production server'
    }
  ],
  tags: [
    {
      name: 'HMS Rooms',
      description: 'HMS (100ms) video room management operations'
    },
    {
      name: 'Authentication',
      description: 'JWT token generation for HMS client SDKs'
    },
    {
      name: 'Webhooks',
      description: 'HMS webhook event processing and automation'
    },
    {
      name: 'Call Sessions',
      description: 'Call session data, summaries, and metadata management'
    }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT Bearer token for authentication'
      }
    },
    schemas: {
      // Error Response Schemas
      ErrorResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: false
          },
          error: {
            type: 'object',
            properties: {
              message: {
                type: 'string',
                example: 'Validation error message'
              },
              type: {
                type: 'string',
                enum: ['ValidationError', 'NotFoundError', 'AuthenticationError', 'AuthorizationError', 'ExternalServiceError', 'InternalServerError'],
                example: 'ValidationError'
              },
              details: {
                type: 'object',
                additionalProperties: true,
                example: { field: 'name', value: '' }
              }
            },
            required: ['message', 'type']
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            example: '2025-09-21T18:09:41.520Z'
          },
          path: {
            type: 'string',
            example: '/api/calls/create-room'
          },
          method: {
            type: 'string',
            example: 'POST'
          }
        },
        required: ['success', 'error', 'timestamp', 'path', 'method']
      },

      // Success Response Schemas
      SuccessResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true
          },
          message: {
            type: 'string',
            example: 'Operation completed successfully'
          },
          data: {
            type: 'object',
            additionalProperties: true
          }
        },
        required: ['success', 'message']
      },

      // HMS Room Schemas
      HMSRoom: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            example: '68d05320252d7b52c526f900'
          },
          name: {
            type: 'string',
            example: 'Sales Call Room'
          },
          enabled: {
            type: 'boolean',
            example: true
          },
          description: {
            type: 'string',
            example: 'Room for sales team video calls'
          },
          customer_id: {
            type: 'string',
            example: '68c3e3c8145cb4e8449b0ed0'
          },
          app_id: {
            type: 'string',
            example: '68c3e3c8145cb4e8449b0ed1'
          },
          recording_info: {
            type: 'object',
            properties: {
              enabled: {
                type: 'boolean',
                example: true
              }
            }
          },
          template_id: {
            type: 'string',
            example: '68c3e413033903926e62009a'
          },
          template: {
            type: 'string',
            example: 'VC-lingering-limit-242748'
          },
          region: {
            type: 'string',
            example: 'in'
          },
          created_at: {
            type: 'string',
            format: 'date-time',
            example: '2025-09-21T19:33:52.997Z'
          },
          updated_at: {
            type: 'string',
            format: 'date-time',
            example: '2025-09-21T19:33:52.986Z'
          },
          large_room: {
            type: 'boolean',
            example: false
          }
        },
        required: ['id', 'name', 'enabled']
      },

      CreateRoomRequest: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            minLength: 1,
            maxLength: 100,
            example: 'Sales Call Room',
            description: 'Name of the HMS room (required, non-empty)'
          },
          description: {
            type: 'string',
            maxLength: 500,
            example: 'Room for sales team video calls',
            description: 'Optional description of the room'
          },
          template_id: {
            type: 'string',
            example: '68c3e413033903926e62009a',
            description: 'Optional HMS template ID for room configuration'
          },
          recording_info: {
            type: 'object',
            properties: {
              enabled: {
                type: 'boolean',
                example: true,
                description: 'Whether recording is enabled for this room'
              },
              upload_info: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    example: 's3'
                  },
                  location: {
                    type: 'string',
                    example: 'us-west-2'
                  },
                  prefix: {
                    type: 'string',
                    example: 'recordings/'
                  },
                  options: {
                    type: 'object',
                    properties: {
                      region: {
                        type: 'string',
                        example: 'us-west-2'
                      }
                    }
                  },
                  credentials: {
                    type: 'object',
                    properties: {
                      key: {
                        type: 'string',
                        example: 'ACCESS_KEY_ID'
                      },
                      secret: {
                        type: 'string',
                        example: 'SECRET_ACCESS_KEY'
                      }
                    }
                  }
                }
              }
            }
          }
        },
        required: ['name']
      },

      UpdateRoomRequest: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            minLength: 1,
            maxLength: 100,
            example: 'Updated Sales Call Room',
            description: 'Updated name of the HMS room'
          },
          description: {
            type: 'string',
            maxLength: 500,
            example: 'Updated room description',
            description: 'Updated description of the room'
          },
          recording_info: {
            type: 'object',
            properties: {
              enabled: {
                type: 'boolean',
                example: false,
                description: 'Whether recording is enabled for this room'
              }
            }
          }
        },
        description: 'At least one field must be provided for update'
      },

      // Auth Token Schemas
      AuthTokenRequest: {
        type: 'object',
        properties: {
          userId: {
            type: 'string',
            minLength: 1,
            example: 'user_12345',
            description: 'Unique identifier for the user joining the room'
          },
          roomId: {
            type: 'string',
            minLength: 1,
            example: 'room_67890',
            description: 'HMS room ID that the user wants to join'
          },
          role: {
            type: 'string',
            minLength: 1,
            example: 'participant',
            description: 'User role in the room (e.g., participant, host, moderator)'
          },
          issuedAt: {
            type: 'integer',
            minimum: 0,
            example: 1695395400,
            description: 'Unix timestamp when the token was issued (optional)'
          },
          notValidBefore: {
            type: 'integer',
            minimum: 0,
            example: 1695395400,
            description: 'Unix timestamp before which the token is not valid (optional)'
          },
          validForSeconds: {
            type: 'integer',
            minimum: 1,
            example: 3600,
            description: 'Number of seconds the token is valid for (optional)'
          }
        },
        required: ['userId', 'roomId', 'role']
      },

      AuthTokenResponse: {
        type: 'object',
        properties: {
          authToken: {
            type: 'object',
            properties: {
              token: {
                type: 'string',
                example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                description: 'JWT token for HMS client SDK authentication'
              }
            }
          },
          userId: {
            type: 'string',
            example: 'user_12345'
          },
          roomId: {
            type: 'string',
            example: 'room_67890'
          },
          role: {
            type: 'string',
            example: 'participant'
          }
        }
      },

      // Call Session Schemas
      CallSession: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            example: 'session_123456',
            description: 'Unique call session identifier'
          },
          roomId: {
            type: 'string',
            example: 'room_67890',
            description: 'HMS room ID for this session'
          },
          status: {
            type: 'string',
            enum: ['active', 'completed', 'failed'],
            example: 'completed',
            description: 'Current status of the call session'
          },
          startTime: {
            type: 'string',
            format: 'date-time',
            example: '2025-09-21T19:00:00.000Z',
            description: 'When the call session started'
          },
          endTime: {
            type: 'string',
            format: 'date-time',
            example: '2025-09-21T19:30:00.000Z',
            description: 'When the call session ended (if completed)'
          },
          recordingUrl: {
            type: 'string',
            example: 'room_67890/session_123456/recording_1703123456789_abc123def456.mp4',
            description: 'Google Cloud Storage path to the recording file'
          },
          transcriptUrl: {
            type: 'string',
            example: 'room_67890/session_123456/transcript_1703123456789_abc123def456.txt',
            description: 'Google Cloud Storage path to the transcript file'
          },
          summary: {
            type: 'object',
            properties: {
              text: {
                type: 'string',
                example: 'This call discussed quarterly sales targets and customer feedback...',
                description: 'AI-generated summary of the call'
              },
              generatedAt: {
                type: 'string',
                format: 'date-time',
                example: '2025-09-21T19:35:00.000Z',
                description: 'When the summary was generated'
              }
            }
          }
        }
      },

      UpdateSummaryRequest: {
        type: 'object',
        properties: {
          summaryText: {
            type: 'string',
            minLength: 1,
            example: 'Updated call summary with key discussion points...',
            description: 'Updated summary text for the call session'
          }
        },
        required: ['summaryText']
      },

      // Webhook Schemas
      HMSWebhookEvent: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['beam.recording.success', 'recording.success', 'transcription.success', 'transcription.started.success'],
            example: 'beam.recording.success',
            description: 'Type of HMS webhook event'
          },
          id: {
            type: 'string',
            example: 'webhook_event_123',
            description: 'Unique identifier for the webhook event'
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            example: '2025-09-21T19:30:00.000Z',
            description: 'When the webhook event occurred'
          },
          data: {
            type: 'object',
            properties: {
              session_id: {
                type: 'string',
                example: 'session_123456'
              },
              room_id: {
                type: 'string',
                example: 'room_67890'
              },
              recording_presigned_url: {
                type: 'string',
                example: 'https://hms-recordings.s3.amazonaws.com/recording.mp4?...'
              },
              transcript_txt_presigned_url: {
                type: 'string',
                example: 'https://hms-transcripts.s3.amazonaws.com/transcript.txt?...'
              },
              recording_id: {
                type: 'string',
                example: 'recording_789'
              },
              location: {
                type: 'string',
                example: 's3://bucket/path/recording.mp4'
              },
              size: {
                type: 'integer',
                example: 1048576
              },
              duration: {
                type: 'integer',
                example: 1800
              },
              status: {
                type: 'string',
                example: 'success'
              }
            }
          }
        },
        required: ['type', 'id', 'timestamp', 'data']
      }
    }
  },
  security: [
    {
      BearerAuth: []
    }
  ]
};

// Options for swagger-jsdoc
const swaggerOptions = {
  definition: swaggerDefinition,
  apis: [
    './src/api/routes/*.ts',
    './src/api/controllers/*.ts',
    './src/middleware/*.ts'
  ]
};

// Generate swagger specification
const swaggerSpec = swaggerJsdoc(swaggerOptions);

export default swaggerSpec;