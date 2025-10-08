import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Player } from './players.schema';

@Injectable()
export class PlayersService {
  constructor(@InjectModel(Player.name) private model: Model<Player>) {}

  findAll() {
    return this.model.find().exec();
  }
  findOne(id: string) {
    return this.model.findById(id).exec();
  }
  create(data: Partial<Player>) {
    return new this.model(data).save();
  }
  update(id: string, data: Partial<Player>) {
    return this.model.findByIdAndUpdate(id, data, { new: true });
  }
  delete(id: string) {
    return this.model.findByIdAndDelete(id);
  }
  async search(query: string) {
    if (!query || query.trim() === '') return [];

    return this.model
      .find({
        $or: [
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } },
        ],
      })
      .limit(20)
      .exec();
  }
}
