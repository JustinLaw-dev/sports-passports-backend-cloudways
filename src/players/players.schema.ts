import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Player extends Document {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop()
  gender: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Date })
  dateOfBirth: Date;

  @Prop({ type: Object })
  address: {
    city?: string;
    stateProvince?: string;
    postalCode?: string;
    countryCode: string;
  };

  @Prop({ type: [String] })
  positions: string[];

  @Prop({ type: [Object] })
  teams: any[];

  @Prop({ type: Object })
  physicalAttributes: {
    heightInches?: number;
    weightPounds?: number;
  };

  @Prop({ type: Object })
  academicInfo: {
    gpa?: number;
    graduationYear?: number;
    satScore?: number;
    actScore?: number;
  };

  @Prop({ type: Object })
  verification: {
    hasDocuments: boolean;
    status: string;
    verifiedAt?: Date;
  };
}

export const PlayerSchema = SchemaFactory.createForClass(Player);
