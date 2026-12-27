<script setup>
import { useForm } from '../src/vue.js';

const props = defineProps({ user: Object, received: Object });

const form = useForm({ ...props.user });

function save() {
    form.transform(form.getDirty).patch('/vue');
}
</script>

<template>
    <h1>Edit user</h1>
    <form @submit.prevent="save">
        <fieldset>
            <legend>Profile <span v-if="form.hasDirty('name', 'email')" class="changed">changed</span></legend>
            <label>
                Name <span v-if="form.dirtyFields.name" class="changed">changed</span>
                <input v-model="form.name" name="name" />
            </label>
            <span v-if="form.errors.name" class="error">{{ form.errors.name }}</span>
            <label>
                Email <span v-if="form.dirtyFields.email" class="changed">changed</span>
                <input v-model="form.email" name="email" />
            </label>
        </fieldset>
        <fieldset>
            <legend>Address <span v-if="form.hasDirty('address')" class="changed">changed</span></legend>
            <label>
                City <span v-if="form.hasDirty('address.city')" class="changed">changed</span>
                <input v-model="form.address.city" name="city" />
            </label>
            <label>
                Postcode <span v-if="form.hasDirty('address.zip')" class="changed">changed</span>
                <input v-model="form.address.zip" name="zip" />
            </label>
        </fieldset>
        <button :disabled="!form.hasDirty() || form.processing">Save</button>
        <button type="button" @click="form.reset()">Reset</button>
    </form>
    <p>Will be sent:</p>
    <pre id="dirty">{{ JSON.stringify(form.getDirty()) }}</pre>
    <p>The server got last time:</p>
    <pre id="received">{{ JSON.stringify(received) }}</pre>
</template>
