import asyncio

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from .config import settings

_client = None


def client():
    global _client
    if _client is None:
        _client = boto3.client(
            "s3", endpoint_url=settings.s3_endpoint, aws_access_key_id=settings.s3_access_key,
            aws_secret_access_key=settings.s3_secret_key, region_name="us-east-1",
            config=Config(signature_version="s3v4", s3={"addressing_style": "path"}, retries={"max_attempts": 2},
                          connect_timeout=3, read_timeout=10))
    return _client


def _ensure_bucket() -> None:
    c = client()
    try:
        c.head_bucket(Bucket=settings.s3_bucket)
    except ClientError:
        c.create_bucket(Bucket=settings.s3_bucket)


def _put(key: str, data: bytes, content_type: str) -> None:
    _ensure_bucket()
    client().put_object(Bucket=settings.s3_bucket, Key=key, Body=data, ContentType=content_type)


def _get(key: str) -> bytes:
    return client().get_object(Bucket=settings.s3_bucket, Key=key)["Body"].read()


def _check() -> bool:
    try:
        _ensure_bucket()
        return True
    except Exception:
        return False


async def put_bytes(key: str, data: bytes, content_type: str = "application/octet-stream") -> None:
    await asyncio.to_thread(_put, key, data, content_type)


async def get_bytes(key: str) -> bytes:
    return await asyncio.to_thread(_get, key)


async def check_s3() -> bool:
    return await asyncio.to_thread(_check)
