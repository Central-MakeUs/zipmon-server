import { Injectable } from '@nestjs/common';
import { ZoneInfo } from './const/section.const';
import { GetSectionsResponseDto } from './dto/response/get-sections-response.dto';
import { SectionsRepository } from './repositories/sections.repository';

@Injectable()
export class SectionsService {
  constructor(private readonly sectionsRepository: SectionsRepository) {}

  async findSections(): Promise<GetSectionsResponseDto> {
    const [sections, zones, furniture] = await Promise.all([
      this.sectionsRepository.findSectionsWithMonsterType(),
      this.sectionsRepository.findZones(),
      this.sectionsRepository.findFurniture(),
    ]);

    return {
      sections: sections.map((section) => ({
        code: section.code,
        name: section.name,
        sort: section.sort,
        monsterType: {
          code: section.monsterType.code,
          name: section.monsterType.name,
        },
        zones: zones
          .filter((zone) => zone.sectionCode === section.code)
          .map((zone) => ({
            code: zone.code,
            name: zone.name,
            monsterColor: zone.monsterColor,
            sort: zone.sort,
            furniture: furniture
              .filter((item) => item.zoneCode === zone.code)
              .map((item) => ({
                code: item.code,
                name: item.name,
                standOrder: item.standOrder,
              })),
          })),
      })),
    };
  }

  /** 구역 코드로 찾는 표. 섹션 → 구역 순서대로 들어 있다. */
  async findZoneInfoMap(): Promise<Map<string, ZoneInfo>> {
    const { sections } = await this.findSections();
    const zones = sections.flatMap((section) =>
      section.zones.map((zone) => ({ section, zone })),
    );

    return new Map(
      zones.map(({ section, zone }, order) => [
        zone.code,
        {
          code: zone.code,
          sectionCode: section.code,
          monsterName: section.monsterType.name,
          order,
          standFurnitureCodes: zone.furniture
            .filter((item) => item.standOrder !== null)
            .map((item) => item.code),
        },
      ]),
    );
  }

  async findUserSectionCodes(userId: number): Promise<string[]> {
    return this.sectionsRepository.findSectionCodesByUserId(userId);
  }
}
