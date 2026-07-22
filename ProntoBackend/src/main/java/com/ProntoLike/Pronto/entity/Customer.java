package com.ProntoLike.Pronto.entity;

import org.springframework.data.annotation.Id;

import jakarta.persistence.GeneratedValue;

public class Customer {
 private static final String GenerationType = null;
 @Id
//  @GeneratedValue(strategy=GenerationType.IDENTITY);
 private Long user_id;
 private String emali;
 private String Fullname;
 private Integer age;

}
