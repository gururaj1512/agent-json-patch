'use strict';

// MODULES //

var tape = require( 'tape' );
var parseArrayKeys = require( './../lib/parse_array_keys.js' );
var checkLists = require( './../lib/check_lists.js' );


// VARIABLES //

var LISTS = parseArrayKeys({
	'/items': 'id',
	'/items/*/parts': 'sku',
	'/groups/*/users': 'id'
});


// TESTS //

tape( 'checkLists: the function accepts valid lists and other values', function test( t ) {
	var values;
	var i;

	values = [
		'a',
		null,
		{},
		{
			'items': null,
			'groups': [ null, {} ]
		},
		{
			'items': {
				'id': 5
			}
		},
		{
			'items': [
				{
					'id': 1,
					'parts': [
						{
							'sku': 'a'
						}
					]
				},
				{
					'id': 2,
					'parts': [
						{
							'sku': 'a'
						}
					]
				}
			],
			'other': [ 1, 1 ]
		}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.doesNotThrow( checkLists.bind( null, values[ i ], [], LISTS ), 'value ' + i );
	}
	t.doesNotThrow( checkLists.bind( null, [ 1 ], [ 'tags' ], LISTS ), 'ordinary array' );
	t.end();
});

tape( 'checkLists: the function throws an error for a missing or duplicate ID at every level', function test( t ) {
	t.throws( checkLists.bind( null, [ {} ], [ 'items' ], LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items'
	}, 'missing ID' );

	t.throws( checkLists.bind( null, {
		'items': [
			{
				'id': 'milk'
			},
			{
				'id': 'eggs',
				'parts': [
					{
						'sku': 1
					},
					{
						'sku': '1'
					}
				]
			}
		]
	}, [], LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items/eggs/parts'
	}, 'duplicate ID in a list inside an item' );

	t.throws( checkLists.bind( null, {
		'items': {
			'eggs': {
				'parts': [ 'a' ]
			}
		}
	}, [], LISTS ), {
		'code': 'INVALID_ID',
		'path': '/items/eggs/parts'
	}, 'list below an object which should be a list' );

	t.throws( checkLists.bind( null, {
		'groups': [
			{},
			{
				'users': [ 'a' ]
			}
		]
	}, [], LISTS ), {
		'code': 'INVALID_ID',
		'path': '/groups/1/users'
	}, 'list inside an ordinary array' );
	t.end();
});
