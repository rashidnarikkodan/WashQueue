import { IGetVehicleUseCase } from "../interfaces/vehicle-usecases.interface"
import { VehicleResponseDto } from "../dtos/get-vehicle.dto"
import { IVehicleRepository } from "../../domain/repositories/vehicle.repository"
import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { ForbiddenError } from "@/shared/domain/errors/forbidden-error"
import { VehicleDTOMapper } from "../mappers/vehicle-dto.mapper"

export class GetVehicleUseCase implements IGetVehicleUseCase {
  constructor(private readonly vehicleRepository: IVehicleRepository) {}

  async execute(vehicleId: string, userId: string): Promise<VehicleResponseDto> {
    const vehicle = await this.vehicleRepository.findById(vehicleId)
    if (!vehicle || !vehicle.data.isActive) {
      throw new NotFoundError("Vehicle not found")
    }

    if (vehicle.userId !== userId) {
      throw new ForbiddenError("You are not authorized to view this vehicle")
    }

    return VehicleDTOMapper.toDTO(vehicle)
  }
}
