import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Customer } from "./entities/customer.entity";
import { Repository } from "typeorm";

@Injectable()
export class DefaultCustomerSeeder implements OnModuleInit {
    private readonly logger = new Logger(DefaultCustomerSeeder.name);

    constructor(
        @InjectRepository(Customer)
        private readonly customerRepository: Repository<Customer>,
    ) { }

    async onModuleInit() {
        const defaultCustomer = await this.customerRepository.findOne({ where: { isDefault: true, isSystem: true } });

        if (!defaultCustomer) {
            const newCustomer = this.customerRepository.create({
                name: "Consumidor",
                phone: "(00) 00000-0000",
                phoneIsWhatsapp: false,
                whatsapp: "(00) 0000-0000",
                isDefault: true,
                isSystem: true,
            });
            await this.customerRepository.save(newCustomer);
            this.logger.log("Default customer created.");
        } else {
            this.logger.log("Default customer already exists.");
        }
    }

}