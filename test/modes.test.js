import { describe, it, expect } from 'vitest';
import { mockFetch, siteinfo } from './setup.js';
import nsMode from '../src/core/modes/ns.js';
import actionMode from '../src/core/modes/action.js';
import userMode from '../src/core/modes/user.js';
import categoryMode from '../src/core/modes/category.js';
import historyMode from '../src/core/modes/history.js';
import createHelpMode from '../src/core/modes/help.js';
import sectionMode from '../src/core/modes/section.js';
import langMode from '../src/core/modes/lang.js';
import aboutMode from '../src/core/modes/about.js';
import { createRegistry, defineMode } from '../src/core/services/registry.js';
import tacpIcons from '../src/core/icons.js';

const context = { title: 'Main_Page', namespace: 0, articleId: 1 };
const signal = () => new AbortController().signal;
const labels = ( group ) => group.items.map( ( i ) => i.label );

describe( '/ns', () => {
	it( 'lists namespaces, then searches inside the chosen one', async () => {
		const [ group ] = nsMode.getResults( 'us' );
		expect( labels( group ) ).toEqual( [ 'User', 'User talk' ] );

		const fetch = mockFetch( { 'list=prefixsearch': { query: { prefixsearch: [ { title: 'User:Alice' } ] } } } );
		const [ pages ] = await group.items[ 0 ].mode.getResults( 'Ali', context, signal() );
		expect( labels( pages ) ).toEqual( [ 'Alice' ] );
		expect( fetch.mock.calls[ 0 ][ 0 ] ).toContain( 'psnamespace=2' );
	} );

	it( 'offers to go to or create the typed title in the namespace', async () => {
		mockFetch( { 'list=prefixsearch': { query: { prefixsearch: [ { title: 'User:Alice2' }, { title: 'User:Alice' } ] } } } );
		const sub = nsMode.getResults( 'user' )[ 0 ].items[ 0 ].mode;
		const [ pages, actions ] = await sub.getResults( 'alice', context, signal() );
		expect( labels( pages ) ).toEqual( [ 'Alice', 'Alice2' ] );
		expect( actions.items.map( ( i ) => i.id ) ).toEqual( [ 'go', 'fulltext', 'edit' ] );
		expect( actions.items[ 0 ].title ).toBe( 'User:Alice' );
	} );

	it( 'offers full text first when the typed title has no page', async () => {
		mockFetch( {
			'list=prefixsearch': { query: { prefixsearch: [] } },
			'list=allpages': { query: { allpages: [] } }
		} );
		const sub = nsMode.getResults( 'user' )[ 0 ].items[ 0 ].mode;
		const [ pages, actions ] = await sub.getResults( 'missing', context, signal() );
		expect( pages.items ).toEqual( [] );
		expect( actions.items.map( ( i ) => i.id ) ).toEqual( [ 'fulltext', 'go', 'edit' ] );
	} );

	it( 'uses a UserProfileV2 picture for root user pages, not subpages', async () => {
		mockFetch( {
			'meta=siteinfo': siteinfo,
			'list=prefixsearch': { query: { prefixsearch: [
				{ title: 'User:Alice' }, { title: 'User:Alice/Sandbox' }
			] } },
			'user_name=Alice': { query: [ {
				'profile-avatar': '/images/upv2avatars/x_1.png?r=5'
			} ] }
		} );
		const sub = nsMode.getResults( 'user' )[ 0 ].items[ 0 ].mode;
		const [ group ] = await sub.getResults( 'ali', context, signal() );
		expect( group.items[ 0 ].thumbnail ).toEqual( { url: '/images/upv2avatars/x_1.png?r=5' } );
		expect( group.items[ 1 ].thumbnail ).toBeUndefined();
	} );

	it( 'lists special pages from siteinfo, matching any alias', async () => {
		mockFetch( { 'meta=siteinfo': siteinfo } );
		const sub = nsMode.getResults( 'spec' )[ 0 ].items[ 0 ].mode;
		const [ pages ] = await sub.getResults( '', context, signal() );
		expect( pages.items.length ).toBeGreaterThan( 0 );
		expect( pages.items.every( ( i ) => i.title.indexOf( 'Special:' ) === 0 ) ).toBe( true );
		const [ random ] = await sub.getResults( 'randompage', context, signal() );
		expect( labels( random ) ).toEqual( [ 'Random' ] );
	} );

	it( 'lists pages of the namespace for an empty query', async () => {
		mockFetch( { 'list=allpages': { query: { allpages: [ { title: 'User:Bob' } ] } } } );
		const sub = nsMode.getResults( '' )[ 0 ].items.find( ( i ) => i.label === 'User' ).mode;
		const [ pages ] = await sub.getResults( '', context, signal() );
		expect( labels( pages ) ).toEqual( [ 'Bob' ] );
	} );

	it( 'gives each file found in the File namespace a thumbnail', async () => {
		const fetch = mockFetch( {
			'list=prefixsearch': { query: { prefixsearch: [
				{ title: 'File:Apple.jpg' }, { title: 'File:Pear.svg' }
			] } }
		} );
		const sub = nsMode.getResults( 'file' )[ 0 ].items[ 0 ].mode;
		const [ pages ] = await sub.getResults( 'apple', context, signal() );
		expect( labels( pages ) ).toEqual( [ 'Apple.jpg', 'Pear.svg' ] );
		expect( fetch ).toHaveBeenCalledTimes( 1 );
		pages.items.forEach( ( item, i ) => {
			expect( item.icon ).toBe( tacpIcons.image );
			expect( decodeURIComponent( item.thumbnail.url ) ).toContain(
				'Special:Redirect/file/' + ( i === 0 ? 'Apple.jpg' : 'Pear.svg' ) );
			expect( item.thumbnail.url ).toContain( 'width=40' );
		} );
	} );

	it( 'does not add thumbnails to results outside the File namespace', async () => {
		mockFetch( { 'list=prefixsearch': { query: { prefixsearch: [ { title: 'User:Alice' } ] } } } );
		const sub = nsMode.getResults( 'user' )[ 0 ].items[ 0 ].mode;
		const [ pages ] = await sub.getResults( 'ali', context, signal() );
		expect( pages.items[ 0 ].thumbnail ).toBeUndefined();
	} );
} );

describe( '/action', () => {
	it( 'reads skin portlets and special pages', async () => {
		document.body.innerHTML = '<ul><li id="ca-edit"><a href="/w/index.php?action=edit"><span>Edit</span></a></li>' +
			'<li id="ca-history"><a href="/w/index.php?action=history" title="Past revisions">History</a></li>' +
			'<li id="t-info"><a href="/w/index.php?action=edit">Edit again</a></li>' +
			'<li id="ca-js"><a href="#">JS only</a></li></ul>';
		mockFetch( { 'meta=siteinfo': siteinfo } );
		const [ page, special ] = await actionMode.getResults( '', context, signal() );
		expect( labels( page ) ).toEqual( [ 'Edit', 'History' ] );
		expect( page.items[ 1 ].description ).toBe( 'Past revisions' );
		expect( special.items.map( ( i ) => i.title ) ).toEqual( [ 'Special:RecentChanges', 'Special:Random' ] );

		const [ filtered, specialFiltered ] = await actionMode.getResults( 'random', context, signal() );
		expect( filtered.items ).toEqual( [] );
		expect( labels( specialFiltered ) ).toEqual( [ 'Random' ] );
	} );
} );

describe( '/user', () => {
	it( 'searches users by normalised prefix with contribution links', async () => {
		const fetch = mockFetch( { 'list=allusers': { query: { allusers: [ { name: 'Alice', editcount: 1 } ] } } } );
		const [ group ] = await userMode.getResults( 'ali', context, signal() );
		expect( fetch.mock.calls[ 0 ][ 0 ] ).toContain( 'auprefix=Ali' );
		expect( group.items[ 0 ] ).toMatchObject( { label: 'Alice', title: 'User:Alice', description: '1 edit' } );
		expect( group.items[ 0 ].actions.map( ( a ) => a.id ) ).toEqual( [ 'contribs', 'talk' ] );
	} );

	it( 'uses the Codex user icon when UserProfileV2 returns its default avatar', async () => {
		mockFetch( {
			'meta=siteinfo': siteinfo,
			'list=allusers': { query: { allusers: [ { name: 'Alice', editcount: 1 } ] } },
			'user_name=Alice': { query: [ { 'profile-avatar': '//static.wikitide.net/fischwiki/upv2avatars/default.png' } ] }
		} );
		const [ { items } ] = await userMode.getResults( 'ali', context, signal() );
		expect( items[ 0 ].thumbnail ).toBeUndefined();
		expect( items[ 0 ].icon ).toBe( tacpIcons.user );
	} );

	it( 'shows UserProfileV2 avatars and "about me"; a failed profile only loses its own', async () => {
		mockFetch( {
			'meta=siteinfo': siteinfo,
			'list=allusers': { query: { allusers: [ { name: 'Alice', editcount: 1 }, { name: 'Bob', editcount: 2 } ] } },
			'user_name=Alice': { query: [ { 'profile-avatar': '/images/upv2avatars/x_1.png?r=5', 'profile-aboutme': 'Hi' } ] },
			'user_name=Bob': new Error()
		} );
		const [ { items } ] = await userMode.getResults( '', context, signal() );
		expect( items[ 0 ] ).toMatchObject( { thumbnail: { url: '/images/upv2avatars/x_1.png?r=5' }, description: '1 edit · Hi' } );
		expect( items[ 1 ] ).toMatchObject( { thumbnail: undefined, description: '2 edits' } );
	} );
} );

describe( '/category', () => {
	it( 'lists categories and browses members', async () => {
		mockFetch( {
			'list=allcategories': { query: { allcategories: [ { category: 'Fruit', size: 3 } ] } },
			'list=categorymembers': { query: { categorymembers: [
				{ title: 'Category:Citrus', type: 'subcat' },
				{ title: 'Apple', type: 'page' },
				{ title: 'Banana', type: 'page' }
			] } },
			'prop=categoryinfo': { query: { pages: [
				{ title: 'Category:Citrus', categoryinfo: { size: 7 } }
			] } }
		} );
		const [ group ] = await categoryMode.getResults( 'fr', context, signal() );
		expect( group.items[ 0 ] ).toMatchObject( { label: 'Fruit', description: '3 members' } );

		const [ subcats, pages ] = await group.items[ 0 ].mode.getResults( 'a', context, signal() );
		expect( labels( subcats ) ).toEqual( [ 'Citrus' ] );
		expect( labels( pages ) ).toEqual( [ 'Apple', 'Banana' ] );
		expect( subcats.items[ 0 ].description ).toBe( '7 members' );
		expect( subcats.items[ 0 ].mode ).toBeTruthy();
	} );
} );

describe( '/history', () => {
	it( 'lists revisions with diff links, filtered by user or summary', async () => {
		mockFetch( { 'prop=revisions': { query: { pages: [ { revisions: [
			{ revid: 12, parentid: 11, user: 'Alice', comment: 'typo', timestamp: '2026-10-01T00:00:00Z' },
			{ revid: 11, parentid: 0, user: 'Bob', comment: 'created', timestamp: '2026-09-01T00:00:00Z' }
		] } ] } } } );
		const [ group ] = await historyMode.getResults( 'bob', context, signal() );
		expect( group.items ).toHaveLength( 1 );
		expect( group.items[ 0 ].url ).toContain( 'oldid=11' );
		expect( group.items[ 0 ].actions ).toEqual( [] );

		const [ all ] = await historyMode.getResults( '', context, signal() );
		expect( all.items[ 0 ].actions[ 0 ].url ).toContain( 'diff=12' );
		expect( historyMode.isAvailable( { articleId: 0 } ) ).toBe( false );
	} );

	it( 'leaves no separator when the user is hidden', async () => {
		mockFetch( { 'prop=revisions': { query: { pages: [ { revisions: [
			{ revid: 5, parentid: 4, userhidden: true, commenthidden: true, timestamp: '2026-10-01T00:00:00Z' }
		] } ] } } } );
		const [ group ] = await historyMode.getResults( '', context, signal() );
		expect( group.items[ 0 ].label ).not.toMatch( /·\s*$/ );
		expect( group.items[ 0 ].description ).toBe( '' );
	} );
} );

describe( '/help', () => {
	it( 'lists every mode without a clear-recent command', () => {
		const registry = createRegistry( [] );
		const help = defineMode( createHelpMode( registry ) );
		registry.register( help, true );
		registry.register( defineMode( Object.assign( {}, userMode ) ), true );
		const groups = help.getResults( '', context );
		expect( groups.map( ( g ) => g.id ) ).toEqual( [ 'modes' ] );
		expect( groups[ 0 ].items.map( ( i ) => i.badge ) ).toEqual( [ '/help', '/user' ] );
	} );
} );

describe( '/action menus', () => {
	it( 'groups links by menu, page actions first, gadget menus included', () => {
		document.body.innerHTML =
			'<div id="p-navigation" class="mw-portlet"><h3>Navigation</h3><ul><li id="n-mainpage"><a href="/wiki/Main">Main page</a></li></ul></div>' +
			'<div id="p-views" class="mw-portlet"><ul><li id="ca-edit"><a href="/w/index.php?action=edit">Edit</a></li></ul></div>' +
			'<div id="p-twinkle" class="mw-portlet"><div class="vector-menu-heading">TW</div><ul><li id="tw-warn"><a href="/w/x?tw=warn" title="Warn user">Warn</a></li></ul></div>' +
			'<div id="p-lang" class="mw-portlet"><ul><li class="interlanguage-link"><a href="https://en.example/A">English</a></li></ul></div>';
		return actionMode.getResults( '', context, signal() ).then( ( groups ) => {
			expect( groups.map( ( g ) => g.label ) ).toEqual( [ 'This page', 'Navigation', 'TW', 'Special pages' ] );
			expect( labels( groups[ 2 ] ) ).toEqual( [ 'Warn' ] );
		} );
	} );

	it( 'finds a gadget item by its menu name', async () => {
		const groups = await actionMode.getResults( 'tw', context, signal() );
		expect( groups.find( ( g ) => g.label === 'TW' ).items ).toHaveLength( 1 );
	} );
} );

describe( '/section', () => {
	it( 'numbers headings like the TOC, in both heading markups, with DiscussionTools metadata', () => {
		document.body.innerHTML = '<div id="mw-content-text"><div class="mw-parser-output">' +
			'<div class="mw-heading mw-heading2"><h2 id="History">History</h2><span class="mw-editsection">[edit]</span>' +
			'<div class="ext-discussiontools-init-section-metadata">3 comments</div></div>' +
			'<div class="mw-heading mw-heading4"><h4 id="Early_days">Early days</h4></div>' +
			'<h3><span class="mw-headline" id="Later">Later</span><span class="mw-editsection">[edit]</span></h3>' +
			'<h2><span class="mw-headline" id="Sources">Sources</span></h2>' +
			'</div></div>';
		expect( sectionMode.isAvailable() ).toBe( true );
		const [ group ] = sectionMode.getResults( '' );
		expect( group.items.map( ( i ) => [ i.badge, i.label ] ) ).toEqual( [
			[ '1', 'History' ], [ '1.1', 'Early days' ], [ '1.2', 'Later' ], [ '2', 'Sources' ]
		] );
		expect( group.items[ 0 ] ).toMatchObject( { description: '3 comments', url: '#History' } );
		expect( labels( sectionMode.getResults( 'comments' )[ 0 ] ) ).toEqual( [ 'History' ] );
	} );

	it( 'is unavailable on pages without headings', () => {
		document.body.innerHTML = '<div id="mw-content-text"><p>Short page</p></div>';
		expect( sectionMode.isAvailable() ).toBe( false );
	} );
} );

describe( '/lang', () => {
	it( 'reads interlanguage links from the page', async () => {
		document.body.innerHTML = '<ul><li class="interlanguage-link"><a href="https://en.example/wiki/Apple" hreflang="en" title="Apple – English">English</a></li>' +
			'<li class="interlanguage-link"><a href="https://fr.example/wiki/Pomme" hreflang="fr" title="Pomme – French">Français</a></li></ul>';
		const [ group ] = await langMode.getResults( 'fr', context, signal() );
		expect( group.items ).toEqual( [ expect.objectContaining( { label: 'Français', badge: 'fr', url: 'https://fr.example/wiki/Pomme' } ) ] );
	} );

	it( 'asks the API when the skin renders no language links', async () => {
		document.body.innerHTML = '';
		mockFetch( { 'prop=langlinks': { query: { pages: [ { langlinks: [
			{ lang: 'ja', title: 'りんご', url: 'https://ja.example/wiki/りんご', langname: 'Japanese', autonym: '日本語' }
		] } ] } } } );
		const [ group ] = await langMode.getResults( '', context, signal() );
		expect( group.items[ 0 ] ).toMatchObject( { label: '日本語', badge: 'ja', description: 'りんご – Japanese' } );
		expect( langMode.isAvailable( { articleId: 0 } ) ).toBe( false );
	} );
} );

describe( '/about', () => {
	it( 'shows the version and links, filtered by the query', () => {
		const [ group ] = defineMode( aboutMode ).getResults( '' );
		expect( group.items[ 0 ].label ).toBe( 'TACP 0.0.0-test' );
		expect( group.items[ 0 ].url ).toMatch( /\/releases\/tag\/v0\.0\.0-test$/ );
		expect( group.items.every( ( i ) => i.url.startsWith( 'https://' ) ) ).toBe( true );
		expect( aboutMode.getResults( 'tacp 0.0' )[ 0 ].items ).toHaveLength( 1 );
	} );
} );

describe( 'mode icons', () => {
	it( '/help shows each mode with its own icon', () => {
		const registry = createRegistry( [] );
		registry.register( defineMode( langMode ), true );
		registry.register( defineMode( aboutMode ), true );
		const [ modes ] = defineMode( createHelpMode( registry ) ).getResults( '', context );
		const icons = modes.items.map( ( i ) => i.icon );
		expect( icons[ 0 ] ).toBe( langMode.icon );
		expect( new Set( icons ).size ).toBe( icons.length );
	} );
} );
