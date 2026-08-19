import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

interface MockResponse {
  status: jest.Mock;
  json: jest.Mock;
}

function createMockResponse(): MockResponse {
  const response: Partial<MockResponse> = {};
  response.json = jest.fn();
  response.status = jest.fn().mockReturnValue(response);
  return response as MockResponse;
}

function createHost(
  response: MockResponse,
  request: Record<string, unknown> = {},
): ArgumentsHost {
  return {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ method: 'POST', url: '/api/events', ...request }),
    }),
  } as unknown as ArgumentsHost;
}

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;

  beforeEach(() => {
    filter = new HttpExceptionFilter();
  });

  it('formats a validation (400) HttpException with array messages', () => {
    const response = createMockResponse();
    const host = createHost(response);
    const exception = new BadRequestException({
      message: ['id must be a valid UUID v4'],
      error: 'Bad Request',
    });

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        message: ['id must be a valid UUID v4'],
        path: '/api/events',
      }),
    );
  });

  it('formats an unknown thrown error as a 500 with a generic message', () => {
    const response = createMockResponse();
    const host = createHost(response);

    filter.catch(new Error('unexpected db failure'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        message: 'An unexpected error occurred',
      }),
    );
  });
});
