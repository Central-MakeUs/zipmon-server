# Code Paragraphs (빈 줄 / 단락 구분)

> **zip-mon 에서 다른 점** — spincell-server 의 규칙을 그대로 가져왔다. 예시 코드의 서비스·메시지 상수 이름은 spincell 것이다.

이 프로젝트에서는 **빈 줄 한 줄**로 논리 단계를 구분한다. 비슷한 역할을 하는 코드끼리 묶고, 단계가 바뀔 때만 빈 줄을 넣는다.

## 1. Service 메서드 내부 단락

메서드 안에서는 **논리 블록 단위**로만 빈 줄을 넣는다.

### 1.1 블록 구분 기준 (순서대로 적용)

| 단계 | 내용 | 예시 | 다음에 빈 줄 |
|------|------|------|----------------|
| 입력 검증 | 받은 값만으로 하는 검사 후 throw | `if (followerId === followingId) throw ...` | ✅ |
| 조회 + 존재 검사 | Repository/Service 조회와 그 결과의 null 체크 후 throw. **둘 사이엔 빈 줄을 넣지 않는다**(1.2) | `findUserWithFavoriteGenresById` → `if (!user) throw new NotFoundException(...)` | ✅ |
| 추가 비즈니스 검증 | 중복 검사, 권한 검사 등 | `existsNickname`, `existsPhoneNumber` 후 throw | ✅ |
| 실제 수행 | create/update/delete 등 Repository·Service 호출 | `save`, `create`, `remove` 등 | (메서드 끝) |

- **같은 단계 안**에 있는 코드(연속된 if-throw, 연속된 await 등)는 빈 줄 없이 이어 쓴다.
- **단계가 바뀔 때만** 빈 줄 한 줄을 넣는다.
- `catch` 에서 특정 에러만 바꾸고 나머지를 다시 던지는 마지막 `throw error;` 는 앞의 `if` 에 붙여 쓴다.

### 1.2 조회 직후의 검사는 붙여 쓴다

`const x = …;` 바로 다음 문장이 **`x`를 검사하는 `if`** 면 사이에 빈 줄을 넣지 않는다.
`Promise.all` 결과나 `catch` 안의 `const driverError = …;` 뒤에 오는 `if`도 같다.
둘 사이에 `/** */` 주석이 끼면 주석 앞에 빈 줄 한 줄을 둔다. 주석과 `if` 는 붙인다.

### 1.3 예시 (NestJS/TypeORM 스타일)

`UserFollowService.unfollowUser` — 조회 + 존재 검사 → 수행.

```ts
async unfollowUser(followerId: number, followingId: number): Promise<void> {
  const follow =
    await this.userFollowRepository.findByFollowerIdAndFollowingId(
      followerId,
      followingId,
    );
  if (!follow) {
    throw new NotFoundException(USERS_MESSAGE.NOT_FOLLOWING);
  }

  await this.userFollowRepository.remove(follow);
}
```

`UserProfileService.patchUserProfile`(일부 생략) — 입력 검증 → 조회 + 존재 검사 → 필드별 갱신 → 저장 → 응답.
필드 하나를 고치는 `if` 블록은 각각 한 단락이다.

```ts
async patchUserProfile(
  userId: number,
  updateData: UpdateUserDto,
): Promise<UpdateUserProfileResponseDto> {
  if (
    updateData.profileImage != null &&
    !this.imageStorageService.isOwnImageUrl(
      updateData.profileImage,
      IMAGE_PART.USER_PROFILE,
      userId,
    )
  ) {
    throw new BadRequestException(OWN_IMAGE_URL_MESSAGE);
  }

  const user =
    await this.usersRepository.findUserWithFavoriteGenresById(userId);
  if (!user) {
    throw new NotFoundException(USERS_MESSAGE.USER_NOT_FOUND);
  }

  if (updateData.favoriteGenres != null) {
    user.favoriteGenres = await this.genresService.resolveMany(
      updateData.favoriteGenres,
    );
  }

  if (updateData.bio != null) {
    user.bio = updateData.bio;
  }

  await this.usersRepository.save(user);

  return { id: user.id, profileImage: user.profileImage, ... };
}
```

## 2. 메서드 간 구분

- **메서드와 메서드 사이**에는 빈 줄 **한 줄**을 둔다.

## 3. Controller

- 각 엔드포인트(메서드) 사이에는 빈 줄 한 줄.
- 데코레이터(`@ApiOperation`, `@ApiResponse`, `@Get`, `@Post` 등) 블록 내부는 붙여 쓴다.

## 4. Repository

- 메서드와 메서드 사이에 빈 줄 한 줄.
- 메서드 내부가 짧으면(조회 한 번 + return 등) 단락을 나누지 않아도 된다.
