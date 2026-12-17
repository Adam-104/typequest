package com.typequest;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.util.TimeZone;

@EnableScheduling
@SpringBootApplication
public class TypequestApplication {

	public static void main(String[] args) {
		// All stored times are UTC. The browser converts them to the player's own time zone.
		TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
		SpringApplication.run(TypequestApplication.class, args);
	}

}
