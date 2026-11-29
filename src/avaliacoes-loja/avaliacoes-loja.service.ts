import {
  autorPublico,
  type AutorAvaliacao,
} from '../avaliacoes/autor-publico.js';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAvaliacoesLojaDto } from './dto/create-avaliacoes-loja.dto.js';
import { UpdateAvaliacoesLojaDto } from './dto/update-avaliacoes-loja.dto.js';

export interface FiltroAvaliacoesLoja {
  loja_id?: number;
  usuario_id?: number;
}

const AUTOR = {
  select: { id: true, nome: true, username: true, foto_perfil_url: true },
} as const;

function comAutor<Avaliacao extends { usuario: AutorAvaliacao }>(
  avaliacao: Avaliacao,
) {
  return { ...avaliacao, usuario: autorPublico(avaliacao.usuario) };
}

@Injectable()
export class AvaliacoesLojaService {
  constructor(private readonly prisma: PrismaService) {}

  async create(usuarioId: number, dto: CreateAvaliacoesLojaDto) {
    const loja = await this.prisma.lojas.findUnique({
      where: { id: dto.loja_id },
    });
    if (!loja) {
      throw new NotFoundException(`Loja com ID ${dto.loja_id} não encontrada!`);
    }

    const criada = await this.prisma.avaliacoes_Loja.create({
      data: {
        loja_id: dto.loja_id,
        nota: dto.nota,
        comentario: dto.comentario,
        usuario_id: usuarioId,
      },
      include: { usuario: AUTOR },
    });
    return comAutor(criada);
  }

  async findAll(filtros: FiltroAvaliacoesLoja = {}) {
    const avaliacoes = await this.prisma.avaliacoes_Loja.findMany({
      where: {
        loja_id: filtros.loja_id,
        usuario_id: filtros.usuario_id,
      },
      include: { usuario: AUTOR, lojas: { select: { id: true, nome: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return avaliacoes.map(comAutor);
  }

  async findOne(id: number) {
    const avaliacao = await this.prisma.avaliacoes_Loja.findUnique({
      where: { id },
      include: { usuario: AUTOR },
    });
    if (!avaliacao) {
      throw new NotFoundException(`Avaliação com ID ${id} não encontrada!`);
    }
    return comAutor(avaliacao);
  }

  async update(id: number, usuarioId: number, dto: UpdateAvaliacoesLojaDto) {
    const avaliacao = await this.findOne(id);

    if (avaliacao.usuario_id !== usuarioId) {
      throw new ForbiddenException(
        'Você não tem permissão para alterar esta avaliação.',
      );
    }

    const atualizada = await this.prisma.avaliacoes_Loja.update({
      where: { id },
      data: { nota: dto.nota, comentario: dto.comentario },
      include: { usuario: AUTOR },
    });
    return comAutor(atualizada);
  }

  async remove(id: number, usuarioId: number) {
    const avaliacao = await this.findOne(id);

    if (avaliacao.usuario_id !== usuarioId) {
      throw new ForbiddenException(
        'Você não tem permissão para excluir esta avaliação.',
      );
    }

    return this.prisma.avaliacoes_Loja.delete({ where: { id } });
  }
}
