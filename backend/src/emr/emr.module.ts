import { Module } from '@nestjs/common';
import { EMR_PROVIDER } from './emr-provider';
import { MockEmrProvider } from './mock-emr.provider';

@Module({
  providers: [{ provide: EMR_PROVIDER, useClass: MockEmrProvider }],
  exports: [EMR_PROVIDER],
})
export class EmrModule {}
