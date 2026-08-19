import {
  IsDateString,
  IsDefined,
  IsObject,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class CreateEventDto {
  @IsUUID('4', { message: 'id must be a valid UUID v4' })
  id: string;

  @IsString()
  @MinLength(1)
  user_id: string;

  @IsString()
  @MinLength(1)
  event_type: string;

  @IsDefined()
  @IsObject({ message: 'payload must be a JSON object' })
  payload: Record<string, unknown>;

  @IsDateString(
    {},
    { message: 'timestamp must be a valid ISO 8601 date string' },
  )
  timestamp: string;
}
