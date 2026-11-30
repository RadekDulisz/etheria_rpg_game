#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { RpgApplicationStack } from '../lib/rpg-application-stack';
import { RpgDataStack } from '../lib/rpg-data-stack';

const app = new cdk.App();
const region = process.env.CDK_DEFAULT_REGION ?? 'eu-north-1';
const account = process.env.CDK_DEFAULT_ACCOUNT;
const environment: cdk.Environment = account ? { account, region } : { region };

const dataStack = new RpgDataStack(app, 'RpgDataStack', {
  env: environment,
  description: 'Stateful data services for Kroniki Etherii',
  terminationProtection: true,
});

const applicationStack = new RpgApplicationStack(app, 'RpgApplicationStack', {
  env: environment,
  description: 'Web and container services for Kroniki Etherii',
  data: dataStack.resources,
});

applicationStack.addStackDependency(dataStack);

for (const stack of [dataStack, applicationStack]) {
  cdk.Tags.of(stack).add('Project', 'etheria-rpg');
  cdk.Tags.of(stack).add('Environment', 'demo');
  cdk.Tags.of(stack).add('ManagedBy', 'aws-cdk');
}
