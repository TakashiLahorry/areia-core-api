import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { Store } from '@/stores/entities/store.entity';
import { AuthUserPayload } from './users.service';
import { UserRole } from '@/types/enums/user-role.enum';
export async function resolveUserForStoreAction(
  userRepository: Repository<User>,
  actor: AuthUserPayload | null | undefined,
  store: Store,
  options: { required: boolean },
): Promise<User | null> {
  if (!actor?.id) {
    if (options.required) {
      throw new UnauthorizedException('Autenticação obrigatória para esta operação');
    }
    return null;
  }

  const user = await userRepository.findOne({
    where: { id: actor.id },
    relations: ['tenant', 'store'],
  });

  if (!user?.tenant) {
    throw new ForbiddenException('Usuário não encontrado');
  }

  if (user.tenant.id !== store.tenant.id) {
    throw new ForbiddenException('Usuário não pertence a esta conta');
  }

  if (
    user.role === UserRole.STORE_USER &&
    user.store?.id &&
    user.store.id !== store.id
  ) {
    throw new ForbiddenException('Usuário não pode operar nesta loja');
  }

  if (!user.active) {
    throw new ForbiddenException('Usuário inativo');
  }

  return user;
}

export async function resolveSellerForOrder(
  userRepository: Repository<User>,
  actor: AuthUserPayload | null | undefined,
  store: Store,
  channel: string,
) {
  if (channel !== 'pdv') {
    return null;
  }

  const user = await resolveUserForStoreAction(userRepository, actor, store, {
    required: true,
  });

  if (!user) {
    throw new BadRequestException('Pedidos no PDV exigem usuário autenticado');
  }

  return user;
}
