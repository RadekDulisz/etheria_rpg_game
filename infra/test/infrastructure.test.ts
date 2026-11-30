import * as assert from 'node:assert/strict';
import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { RpgApplicationStack } from '../lib/rpg-application-stack';
import { RpgDataStack } from '../lib/rpg-data-stack';

const app = new cdk.App({
  context: { stage: 'demo', cloudFrontOriginPrefixListId: 'pl-fab65393' },
});
const environment = { account: '111111111111', region: 'eu-north-1' };
const dataStack = new RpgDataStack(app, 'TestDataStack', { env: environment });
const applicationStack = new RpgApplicationStack(app, 'TestApplicationStack', {
  env: environment,
  data: dataStack.resources,
});

const dataTemplate = Template.fromStack(dataStack);
const applicationTemplate = Template.fromStack(applicationStack);

dataTemplate.resourceCountIs('AWS::RDS::DBInstance', 1);
dataTemplate.hasResourceProperties('AWS::RDS::DBInstance', {
  PubliclyAccessible: false,
  StorageEncrypted: true,
  MultiAZ: false,
});
dataTemplate.hasResourceProperties('AWS::ElastiCache::ReplicationGroup', {
  AtRestEncryptionEnabled: true,
  TransitEncryptionEnabled: true,
  CacheNodeType: 'cache.t4g.micro',
});

applicationTemplate.resourceCountIs('AWS::ECS::Service', 1);
applicationTemplate.hasResourceProperties('AWS::ECS::TaskDefinition', {
  Cpu: '256',
  Memory: '512',
  RequiresCompatibilities: ['FARGATE'],
  ContainerDefinitions: Match.arrayWith([
    Match.objectLike({
      PortMappings: Match.arrayWith([Match.objectLike({ ContainerPort: 3000 })]),
    }),
  ]),
});
applicationTemplate.hasResourceProperties('AWS::S3::Bucket', {
  PublicAccessBlockConfiguration: Match.objectLike({
    BlockPublicAcls: true,
    BlockPublicPolicy: true,
  }),
});
applicationTemplate.resourceCountIs('AWS::CloudFront::Distribution', 1);

assert.equal(dataStack.region, 'eu-north-1');
assert.equal(applicationStack.region, 'eu-north-1');
console.log('Infrastructure assertions passed.');
