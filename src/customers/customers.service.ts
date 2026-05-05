import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity';
import { Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(StoreConfig)
    private readonly storeConfigRepository: Repository<StoreConfig>,
  ) { }

  async create(id: string, createCustomerDto: CreateCustomerDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (createCustomerDto.phoneIsWhatsapp) {
      createCustomerDto.whatsapp = createCustomerDto.phone
    }

    const customer = this.customerRepository.create({
      ...createCustomerDto,
      store,
    });

    return this.customerRepository.save(customer);
  }

  async findAll(id: string) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const storeConfig = await this.storeConfigRepository.findOne({ where: { store: { id } } });

    const whereConditions: any[] = [];

    // Sempre incluir clientes vinculados à loja
    whereConditions.push({ store: { id: store.id } });

    // Se preferStoreDefaultCustomer for false, pode incluir cliente do sistema
    if (storeConfig && !storeConfig.preferStoreDefaultCustomer) {
      whereConditions.push({ isSystem: true, store: null });
    }

    if (storeConfig && !storeConfig.onlyStoreCustomers) {
      whereConditions.push({ store: null, isSystem: false });
    }

    return this.customerRepository.find({
      where: whereConditions,
    });
  }

  async findOne(id: string) {
    const customer = await this.customerRepository.findOne({ where: { id } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async findByPhone(phone: string) {
    const customer = await this.customerRepository.findOne({ where: { phone } });
    if (!customer || customer.isSystem) {
      return null;
    }

    return customer;
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customerRepository.findOne({ where: { id } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    if (customer.isSystem) {
      throw new ConflictException('The default system client cannot be updated.');
    }

    if (updateCustomerDto.phoneIsWhatsapp) {
      updateCustomerDto.whatsapp = updateCustomerDto.phone || customer.phone
    }

    const updatedCustomer = this.customerRepository.merge(customer, { ...updateCustomerDto });
    return this.customerRepository.save(updatedCustomer);
  }

  async remove(id: string) {
    const customer = await this.customerRepository.findOne({ where: { id } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    if (customer.isSystem) {
      throw new ConflictException('The default system client cannot be deleted.');
    }

    // Impedir deleção de clientes sem loja vinculada (criados via pedidos online)
    if (!customer.store) {
      throw new ConflictException('Customers created through online orders cannot be deleted.');
    }

    return this.customerRepository.remove(customer);
  }
}
