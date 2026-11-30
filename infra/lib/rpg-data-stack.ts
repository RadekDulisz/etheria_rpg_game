import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elasticache from 'aws-cdk-lib/aws-elasticache';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import type { Construct } from 'constructs';

export interface RpgDataResources {
  readonly vpc: ec2.IVpc;
  readonly workloadSecurityGroup: ec2.ISecurityGroup;
  readonly loadBalancerSecurityGroup: ec2.ISecurityGroup;
  readonly database: rds.IDatabaseInstance;
  readonly databaseSecret: secretsmanager.ISecret;
  readonly redisEndpoint: string;
  readonly redisPort: string;
  readonly redisAuthSecret: secretsmanager.ISecret;
}

export class RpgDataStack extends cdk.Stack {
  public readonly resources: RpgDataResources;

  constructor(scope: Construct, id: string, props: cdk.StackProps) {
    super(scope, id, props);

    const cloudFrontPrefixListId = this.node.tryGetContext('cloudFrontOriginPrefixListId');
    if (typeof cloudFrontPrefixListId !== 'string' || !cloudFrontPrefixListId.startsWith('pl-')) {
      throw new Error('cloudFrontOriginPrefixListId must be configured for eu-north-1');
    }

    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
        {
          name: 'Data',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
      ],
    });

    const workloadSecurityGroup = new ec2.SecurityGroup(this, 'WorkloadSecurityGroup', {
      vpc,
      allowAllOutbound: true,
      description: 'Network identity for the RPG ECS tasks',
    });

    const loadBalancerSecurityGroup = new ec2.SecurityGroup(this, 'LoadBalancerSecurityGroup', {
      vpc,
      allowAllOutbound: true,
      description: 'Public HTTP entry point used as the CloudFront API origin',
    });
    loadBalancerSecurityGroup.addIngressRule(
      ec2.Peer.prefixList(cloudFrontPrefixListId),
      ec2.Port.tcp(80),
      'HTTP from the AWS-managed CloudFront origin-facing prefix list',
    );
    workloadSecurityGroup.addIngressRule(
      loadBalancerSecurityGroup,
      ec2.Port.tcp(3000),
      'API traffic from the load balancer',
    );

    const databaseSecurityGroup = new ec2.SecurityGroup(this, 'DatabaseSecurityGroup', {
      vpc,
      allowAllOutbound: false,
      description: 'PostgreSQL access only from the RPG ECS tasks',
    });
    databaseSecurityGroup.addIngressRule(
      workloadSecurityGroup,
      ec2.Port.tcp(5432),
      'PostgreSQL from ECS tasks',
    );

    const databaseParameterGroup = new rds.ParameterGroup(this, 'DatabaseParameters', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.of('16.15', '16'),
      }),
      parameters: {
        'rds.force_ssl': '1',
      },
    });

    const database = new rds.DatabaseInstance(this, 'Database', {
      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.of('16.15', '16'),
      }),
      credentials: rds.Credentials.fromGeneratedSecret('rpg_app'),
      databaseName: 'rpg_db',
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.BURSTABLE4_GRAVITON,
        ec2.InstanceSize.MICRO,
      ),
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      securityGroups: [databaseSecurityGroup],
      parameterGroup: databaseParameterGroup,
      allocatedStorage: 20,
      maxAllocatedStorage: 50,
      storageType: rds.StorageType.GP3,
      storageEncrypted: true,
      multiAz: false,
      publiclyAccessible: false,
      backupRetention: cdk.Duration.days(1),
      deleteAutomatedBackups: true,
      deletionProtection: false,
      cloudwatchLogsExports: ['postgresql'],
      cloudwatchLogsRetention: cdk.aws_logs.RetentionDays.ONE_WEEK,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    if (!database.secret) {
      throw new Error('RDS generated secret was not created');
    }

    const redisSecurityGroup = new ec2.SecurityGroup(this, 'RedisSecurityGroup', {
      vpc,
      allowAllOutbound: false,
      description: 'Redis-compatible access only from the RPG ECS tasks',
    });
    redisSecurityGroup.addIngressRule(
      workloadSecurityGroup,
      ec2.Port.tcp(6379),
      'Valkey from ECS tasks',
    );

    const redisSubnetGroup = new elasticache.CfnSubnetGroup(this, 'RedisSubnetGroup', {
      description: 'Isolated subnets for the RPG cache',
      subnetIds: vpc.selectSubnets({ subnetType: ec2.SubnetType.PRIVATE_ISOLATED }).subnetIds,
    });

    const redisAuthSecret = new secretsmanager.Secret(this, 'RedisAuthSecret', {
      description: 'Authentication token for the RPG Redis-compatible cache',
      generateSecretString: {
        passwordLength: 48,
        excludePunctuation: true,
      },
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const redis = new elasticache.CfnReplicationGroup(this, 'Redis', {
      replicationGroupDescription: 'Redis-compatible session and cooldown store for the RPG',
      engine: 'valkey',
      engineVersion: '8.2',
      cacheNodeType: 'cache.t4g.micro',
      numCacheClusters: 1,
      automaticFailoverEnabled: false,
      multiAzEnabled: false,
      cacheSubnetGroupName: redisSubnetGroup.ref,
      securityGroupIds: [redisSecurityGroup.securityGroupId],
      atRestEncryptionEnabled: true,
      transitEncryptionEnabled: true,
      transitEncryptionMode: 'required',
      authToken: redisAuthSecret.secretValue.unsafeUnwrap(),
      snapshotRetentionLimit: 1,
    });
    redis.addResourceDependency(redisSubnetGroup);

    this.resources = {
      vpc,
      workloadSecurityGroup,
      loadBalancerSecurityGroup,
      database,
      databaseSecret: database.secret,
      redisEndpoint: redis.attrPrimaryEndPointAddress,
      redisPort: redis.attrPrimaryEndPointPort,
      redisAuthSecret,
    };

    new cdk.CfnOutput(this, 'DatabaseEndpoint', {
      value: database.dbInstanceEndpointAddress,
    });
    new cdk.CfnOutput(this, 'RedisEndpoint', {
      value: redis.attrPrimaryEndPointAddress,
    });
  }
}
