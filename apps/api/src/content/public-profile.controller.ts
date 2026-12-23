import { Controller, Get, Inject, Param } from '@nestjs/common'
import { ContentService } from './content.service'

@Controller('profiles')
export class PublicProfileController {
  constructor(@Inject(ContentService) private readonly content: ContentService) {}

  @Get(':username')
  get(@Param('username') username: string) {
    return this.content.publicProfile(username)
  }
}
